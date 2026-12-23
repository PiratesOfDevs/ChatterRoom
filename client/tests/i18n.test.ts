import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { ChatWindow } from '../src/components/ChatWindow';
import { MessageInput } from '../src/components/MessageInput';
import { RoomHeader } from '../src/components/RoomHeader';
import { LanguageProvider } from '../src/i18n/LanguageContext';
import {
  LOCALE_STORAGE_KEY,
  formatMessage,
  loadLocale,
  saveLocale,
  translate,
  translations,
  type LocaleStorage,
} from '../src/i18n/i18n';
import { Home } from '../src/pages/Home';

const makeStorage = (initial: Record<string, string> = {}): LocaleStorage => {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
};

const renderWithLocale = (element: React.ReactElement, locale: 'en' | 'sw'): string =>
  renderToStaticMarkup(
    React.createElement(LanguageProvider, { initialLocale: locale }, element),
  );

describe('translation dictionaries (#25)', () => {
  it('has exactly the same keys in English and Swahili', () => {
    expect(Object.keys(translations.sw).sort()).toEqual(Object.keys(translations.en).sort());
  });

  it('has a real Swahili translation for every string (no English copies)', () => {
    for (const [key, english] of Object.entries(translations.en)) {
      expect(translations.sw[key as keyof typeof translations.en], key).not.toBe(english);
    }
  });

  it('contains the example Swahili labels from the issue', () => {
    expect(translations.sw.createRoom).toBe('Tengeneza Chumba');
    expect(translations.sw.messageInputLabel).toBe('Tuma Ujumbe');
    expect(translations.sw.userJoined).toContain('ameingia');
  });

  it('interpolates placeholders and leaves unknowns untouched', () => {
    expect(formatMessage('{count} crewmates online', { count: 3 })).toBe('3 crewmates online');
    expect(formatMessage('Hi {name}', {})).toBe('Hi {name}');
    expect(translate('sw', 'crewmatesOnline', { count: 2 })).toBe('2 washiriki mtandaoni');
    expect(translate('en', 'createRoom')).toBe('Create Room');
  });
});

describe('locale persistence (#25)', () => {
  it('defaults to English and round-trips the choice', () => {
    const storage = makeStorage();
    expect(loadLocale(storage)).toBe('en');

    saveLocale('sw', storage);
    expect(storage.getItem(LOCALE_STORAGE_KEY)).toBe('sw');
    expect(loadLocale(storage)).toBe('sw');
  });

  it('falls back to English for stored garbage or throwing storage', () => {
    expect(loadLocale(makeStorage({ [LOCALE_STORAGE_KEY]: 'fr' }))).toBe('en');
    const throwing: LocaleStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(loadLocale(throwing)).toBe('en');
    expect(() => saveLocale('sw', throwing)).not.toThrow();
    expect(loadLocale(null)).toBe('en');
  });
});

describe('localized components (#25)', () => {
  it('renders the room chrome in Swahili when the provider locale is sw', () => {
    const html = renderWithLocale(
      React.createElement(RoomHeader, { roomId: 'room-id-1234', userCount: 2, onLeave: () => {} }),
      'sw',
    );

    expect(html).toContain('Nakili Kiungo');
    expect(html).toContain('Ondoka Chumbani');
    expect(html).toContain('2 washiriki mtandaoni');
    expect(html).toContain('Imesimbwa E2E');
  });

  it('renders a bilingual language selector in the header', () => {
    const html = renderWithLocale(
      React.createElement(RoomHeader, { roomId: 'room-id-1234', userCount: 1 }),
      'en',
    );

    expect(html).toContain('aria-label="Language / Lugha"');
    expect(html).toContain('value="en"');
    expect(html).toContain('value="sw"');
    expect(html).toContain('>English</option>');
    expect(html).toContain('>Kiswahili</option>');
    expect(html).toContain('1 crewmate online');
  });

  it('renders Home in Swahili, including Tengeneza Chumba', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        LanguageProvider,
        { initialLocale: 'sw' },
        React.createElement(MemoryRouter, null, React.createElement(Home)),
      ),
    );

    expect(html).toContain('Tengeneza Chumba');
    expect(html).toContain('Mazungumzo ya siri yaliyosimbwa');
  });

  it('localizes the message input placeholder, label, send button and hint', () => {
    const html = renderWithLocale(React.createElement(MessageInput, { onSend: () => {} }), 'sw');

    expect(html).toContain('aria-label="Tuma Ujumbe"');
    expect(html).toContain('placeholder="Andika ujumbe wako…"');
    expect(html).toContain('>Tuma</button>');
    expect(html).toContain('Bonyeza');
    expect(html).toContain('kwa mstari mpya');
  });

  it('localizes the empty chat state', () => {
    const html = renderWithLocale(React.createElement(ChatWindow, { messages: [] }), 'sw');

    expect(html).toContain('Hakuna jumbe bado.');
    expect(html).toContain('Tuma ujumbe kuanza kuzungumza!');
    expect(html).toContain('aria-label="Jumbe za mazungumzo"');
  });

  it('defaults to English outside a provider (existing bare renders unchanged)', () => {
    const html = renderToStaticMarkup(React.createElement(MessageInput, { onSend: () => {} }));

    expect(html).toContain('placeholder="Send a message across the deck…"');
    expect(html).toContain('aria-label="Message input"');
    expect(html).toContain('>Send</button>');
  });
});
