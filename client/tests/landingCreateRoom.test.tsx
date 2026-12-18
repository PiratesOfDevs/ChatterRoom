// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Home } from '../src/pages/Home';
import { setUpLandingBrowser } from './landingTestEnv';

// Room ids are 8 random bytes and keys 32 random bytes, both written as lowercase hex
const ROOM_URL = /^\/room\/([0-9a-f]{16})#([0-9a-f]{64})$/;

/** Stands in for the room page and shows the address the landing page navigated to. */
const RoomAddress: React.FC = () => {
  const { pathname, hash } = useLocation();
  return <p data-testid="room-address">{`${pathname}${hash}`}</p>;
};

const renderLanding = () =>
  render(
    <MemoryRouter initialEntries={['/']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/room/:roomId" element={<RoomAddress />} />
      </Routes>
    </MemoryRouter>,
  );

const roomAddress = () => screen.getByTestId('room-address').textContent ?? '';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Landing page: Create Room on desktop', () => {
  it('opens a new room with a room id and a secret key in the address', () => {
    setUpLandingBrowser({ width: 1440, height: 900 });
    renderLanding();

    fireEvent.click(screen.getByRole('button', { name: /create room/i }));

    expect(roomAddress()).toMatch(ROOM_URL);
  });

  it('creates a different room id and key on every click', () => {
    setUpLandingBrowser({ width: 1440, height: 900 });
    renderLanding();
    fireEvent.click(screen.getByRole('button', { name: /create room/i }));
    const first = roomAddress();
    cleanup();

    renderLanding();
    fireEvent.click(screen.getByRole('button', { name: /create room/i }));
    const second = roomAddress();

    const [, firstId, firstKey] = first.match(ROOM_URL) ?? [];
    const [, secondId, secondKey] = second.match(ROOM_URL) ?? [];
    expect(secondId).not.toBe(firstId);
    expect(secondKey).not.toBe(firstKey);
  });

  it('opens a new room from the Try it button in the header', () => {
    setUpLandingBrowser({ width: 1440, height: 900 });
    renderLanding();

    const header = screen.getByRole('banner');
    fireEvent.click(within(header).getByRole('button', { name: /try it/i }));

    expect(roomAddress()).toMatch(ROOM_URL);
  });

  it('opens a new room from Try it now in the About section', async () => {
    setUpLandingBrowser({ width: 1440, height: 900 });
    renderLanding();

    fireEvent.click(screen.getByRole('button', { name: /how it works/i }));
    fireEvent.click(await screen.findByRole('button', { name: /try it now/i }));

    expect(roomAddress()).toMatch(ROOM_URL);
  });
});

describe('Landing page: Create Room on a phone', () => {
  it('opens a new room with a room id and a secret key in the address', () => {
    setUpLandingBrowser({ width: 390, height: 844 });
    renderLanding();

    fireEvent.click(screen.getByRole('button', { name: /create room/i }));

    expect(roomAddress()).toMatch(ROOM_URL);
  });

  it('opens a new room from the Try it button in the top bar', () => {
    setUpLandingBrowser({ width: 390, height: 844 });
    renderLanding();

    fireEvent.click(screen.getAllByRole('button', { name: /^try it$/i })[0]);

    expect(roomAddress()).toMatch(ROOM_URL);
  });

  it('opens a new room from Try it now in the About section', () => {
    setUpLandingBrowser({ width: 390, height: 844 });
    renderLanding();

    fireEvent.click(screen.getByRole('button', { name: /try it now/i }));

    expect(roomAddress()).toMatch(ROOM_URL);
  });
});
