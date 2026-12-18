// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Home } from '../src/pages/Home';
import { setUpLandingBrowser } from './landingTestEnv';

const renderLanding = () =>
  render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Home />
    </MemoryRouter>,
  );

// Only the phone layout has the collapsible menu button; only the desktop layout has the side rail back-to-start button
const showsPhoneLayout = () => screen.queryByRole('button', { name: 'Open menu' }) !== null;
const showsDesktopLayout = () => screen.queryByRole('button', { name: 'ChatterRoom, back to the start' }) !== null;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Landing page: desktop or phone layout by screen size', () => {
  // The desktop layout needs a screen at least 768px wide AND at least 500px tall
  it.each([
    { screen: 'narrowest supported phone', width: 360, height: 640 },
    { screen: 'widest phone width', width: 767, height: 900 },
    { screen: 'tall enough but one pixel short of desktop height', width: 1024, height: 499 },
    { screen: 'phone turned sideways', width: 844, height: 390 },
  ])('shows the phone layout on a $screen ($width x $height)', ({ width, height }) => {
    setUpLandingBrowser({ width, height });
    renderLanding();

    expect(showsPhoneLayout()).toBe(true);
    expect(showsDesktopLayout()).toBe(false);
  });

  it.each([
    { screen: 'smallest desktop screen', width: 768, height: 500 },
    { screen: 'laptop', width: 1440, height: 900 },
  ])('shows the desktop layout on a $screen ($width x $height)', ({ width, height }) => {
    setUpLandingBrowser({ width, height });
    renderLanding();

    expect(showsDesktopLayout()).toBe(true);
    expect(showsPhoneLayout()).toBe(false);
  });
});

describe('Landing page (phone): hero and menu', () => {
  it('shows the brand, welcome heading, short explanation, calls to action and a collapsed menu', () => {
    setUpLandingBrowser({ width: 390, height: 844 });
    renderLanding();

    const topBar = screen.getByRole('banner');
    expect(topBar.textContent).toContain('ChatterRoom');
    expect(screen.getByRole('heading', { level: 1, name: 'Welcome to ChatterRoom' })).toBeTruthy();
    expect(screen.getByText(/private chat rooms that vanish when the crew leaves/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /create room/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /how it works/i })).toBeTruthy();
    expect(within(topBar).getByRole('button', { name: /^try it$/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Open menu' }).getAttribute('aria-expanded')).toBe('false');
  });

  it('opens the menu with every section and the GitHub link', () => {
    setUpLandingBrowser({ width: 390, height: 844 });
    renderLanding();

    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));

    expect(screen.getByRole('button', { name: 'Close menu' }).getAttribute('aria-expanded')).toBe('true');
    const sections = within(screen.getByRole('navigation', { name: 'Sections' })).getAllByRole('button');
    expect(sections.map((button) => button.textContent)).toEqual(['Home', 'About', 'Features', 'Tech stack', 'Crew']);
    const github = screen.getAllByRole('link', { name: 'ChatterRoom on GitHub' });
    github.forEach((link) => expect(link.getAttribute('href')).toBe('https://github.com/PiratesOfDevs/ChatterRoom'));
  });

  it('closes the menu after a section is picked', () => {
    setUpLandingBrowser({ width: 390, height: 844 });
    renderLanding();

    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Sections' })).getByRole('button', { name: 'About' }));

    expect(screen.getByRole('button', { name: 'Open menu' }).getAttribute('aria-expanded')).toBe('false');
  });
});
