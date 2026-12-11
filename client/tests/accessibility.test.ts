import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ChatWindow, getIncomingAnnouncement, type ChatMessage } from '../src/components/ChatWindow';
import { MessageInput } from '../src/components/MessageInput';
import { Modal } from '../src/components/Modal';
import { RoomHeader } from '../src/components/RoomHeader';
import { isEscapeKey, nextFocusableIndex, trapTabKey } from '../src/lib/focusTrap';

const message = (overrides: Partial<ChatMessage>): ChatMessage => ({
  id: '1',
  sender: 'Peer',
  content: 'Ahoy!',
  timestamp: Date.UTC(2026, 0, 15, 9, 5),
  isMine: false,
  ...overrides,
});

describe('incoming message announcements (#24)', () => {
  it('announces the latest peer message with its sender', () => {
    expect(getIncomingAnnouncement([message({ id: '1', content: 'first' }), message({ id: '2', content: 'second' })]))
      .toBe('New message from Peer: second');
  });

  it('announces system notices verbatim', () => {
    expect(getIncomingAnnouncement([message({ type: 'system', sender: 'System', content: 'A user joined the room' })]))
      .toBe('A user joined the room');
  });

  it('does not announce my own messages', () => {
    expect(getIncomingAnnouncement([message({ isMine: true, sender: 'You', content: 'mine' })])).toBe('');
    expect(getIncomingAnnouncement([])).toBe('');
  });

  it('renders a polite sr-only live region for the latest incoming message', () => {
    const html = renderToStaticMarkup(
      React.createElement(ChatWindow, { messages: [message({})] }),
    );

    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('sr-only');
    expect(html).toContain('New message from Peer: Ahoy!');
    // The scrolling feed itself stays silent so messages are not announced twice.
    expect(html).toContain('aria-live="off"');
  });

  it('renders no announcer when only my own messages exist', () => {
    const html = renderToStaticMarkup(
      React.createElement(ChatWindow, { messages: [message({ isMine: true, sender: 'You' })] }),
    );

    expect(html).not.toContain('role="status"');
  });
});

describe('focus trap (#24)', () => {
  it('moves forward and wraps from last to first', () => {
    expect(nextFocusableIndex(0, 3, false)).toBe(1);
    expect(nextFocusableIndex(2, 3, false)).toBe(0);
  });

  it('moves backward and wraps from first to last with Shift', () => {
    expect(nextFocusableIndex(2, 3, true)).toBe(1);
    expect(nextFocusableIndex(0, 3, true)).toBe(2);
  });

  it('enters at the first (or last, with Shift) element from outside the trap', () => {
    expect(nextFocusableIndex(-1, 3, false)).toBe(0);
    expect(nextFocusableIndex(-1, 3, true)).toBe(2);
  });

  it('stays put when there is a single element and does nothing with none', () => {
    expect(nextFocusableIndex(0, 1, false)).toBe(0);
    expect(nextFocusableIndex(0, 0, false)).toBe(-1);
  });

  it('traps Tab: prevents default and focuses the next element', () => {
    const first = { focus: vi.fn() };
    const second = { focus: vi.fn() };
    const event = { key: 'Tab', shiftKey: false, preventDefault: vi.fn() };

    expect(trapTabKey(event, [first, second], 0)).toBe(true);
    expect(event.preventDefault).toHaveBeenCalledTimes(1);
    expect(second.focus).toHaveBeenCalledTimes(1);
    expect(first.focus).not.toHaveBeenCalled();
  });

  it('ignores non-Tab keys and empty dialogs', () => {
    const event = { key: 'Enter', shiftKey: false, preventDefault: vi.fn() };
    expect(trapTabKey(event, [{ focus: vi.fn() }], 0)).toBe(false);
    expect(event.preventDefault).not.toHaveBeenCalled();

    const tabEvent = { key: 'Tab', shiftKey: false, preventDefault: vi.fn() };
    expect(trapTabKey(tabEvent, [], -1)).toBe(false);
    expect(tabEvent.preventDefault).not.toHaveBeenCalled();
  });

  it('recognises Escape (and legacy Esc)', () => {
    expect(isEscapeKey('Escape')).toBe(true);
    expect(isEscapeKey('Esc')).toBe(true);
    expect(isEscapeKey('Enter')).toBe(false);
  });
});

describe('Modal (#24)', () => {
  it('renders an accessible dialog when open and nothing when closed', () => {
    const openHtml = renderToStaticMarkup(
      React.createElement(Modal, { open: true, onClose: () => {}, title: 'Leave this room?' },
        React.createElement('p', null, 'Are you sure?')),
    );
    expect(openHtml).toContain('role="dialog"');
    expect(openHtml).toContain('aria-modal="true"');
    expect(openHtml).toContain('aria-labelledby=');
    expect(openHtml).toContain('Leave this room?');
    expect(openHtml).toContain('Are you sure?');

    const closedHtml = renderToStaticMarkup(
      React.createElement(Modal, { open: false, onClose: () => {}, title: 'Leave this room?' },
        React.createElement('p', null, 'Are you sure?')),
    );
    expect(closedHtml).toBe('');
  });
});

describe('keyboard navigation of the room (#24)', () => {
  it('keeps Copy Link and Leave as natively tabbable buttons with accessible names', () => {
    const html = renderToStaticMarkup(
      React.createElement(RoomHeader, { roomId: 'room-id-1234', userCount: 2, onLeave: () => {} }),
    );

    expect(html).toContain('>Copy Link</button>');
    expect(html).toContain('>Leave Room</button>');
    expect(html).not.toContain('tabindex="-1"');
    expect(html).not.toContain('tabIndex="-1"');
  });

  it('keeps the message textarea labelled and the Send button a real submit button', () => {
    const html = renderToStaticMarkup(React.createElement(MessageInput, { onSend: () => {} }));

    expect(html).toContain('aria-label="Message input"');
    expect(html).toContain('type="submit"');
    expect(html).toContain('>Send</button>');
    expect(html).not.toContain('tabindex="-1"');
  });
});
