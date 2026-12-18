// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Home } from '../src/pages/Home';
import { setUpLandingBrowser } from './landingTestEnv';

const WIDTH = 1440;
const HEIGHT = 900;
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const SECTION_HEADINGS = [
  'Welcome to ChatterRoom',
  'Chat that sinks without a trace.',
  'Private by design, not by promise.',
  'How the ship is built.',
  'The crew who built it.',
];
// Ship width the ocean computes at 1440 x 900: 66% of the height on Home, 5% once it has sailed to the horizon
const SHIP_WIDTH_HOME = '594px';
const SHIP_WIDTH_AWAY = '45px';

/** Reduced-motion preference the test can switch while the page is open; listeners receive `change` like a real MediaQueryList. */
const motionPreference = { reduced: true, listeners: new Set<() => void>() };

const setReducedMotion = (reduced: boolean) => {
  motionPreference.reduced = reduced;
  act(() => motionPreference.listeners.forEach((listener) => listener()));
};

/**
 * Desktop browser with a drawable canvas and a measurable ocean, so the ocean's draw loop runs.
 * The 2D context accepts every drawing call and ignores it; only the ship and bottle styles are inspected.
 */
const setUpOceanBrowser = () => {
  setUpLandingBrowser({ width: WIDTH, height: HEIGHT });
  const desktop = window.matchMedia('(min-width: 768px) and (min-height: 500px)').matches;
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      return query === REDUCED_MOTION ? motionPreference.reduced : desktop;
    },
    media: query,
    addEventListener: (_type: string, listener: () => void) => query === REDUCED_MOTION && motionPreference.listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) => motionPreference.listeners.delete(listener),
  }));

  const gradient = { addColorStop: () => undefined };
  const context = new Proxy({} as Record<string | symbol, unknown>, {
    get: (target, key) => (key in target ? target[key] : key === 'createLinearGradient' ? () => gradient : () => undefined),
    set: (target, key, value) => {
      target[key] = value;
      return true;
    },
  });
  // jsdom's frame timestamps start from a different origin than performance.now(); browsers share one clock
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => window.setTimeout(() => callback(performance.now()), 16));
  vi.stubGlobal('cancelAnimationFrame', (handle: number) => window.clearTimeout(handle));
  HTMLCanvasElement.prototype.getContext = vi.fn(() => context) as unknown as HTMLCanvasElement['getContext'];
  Element.prototype.getBoundingClientRect = vi.fn(() => DOMRect.fromRect({ width: WIDTH, height: HEIGHT }));
};

const renderLanding = () =>
  render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Home />
    </MemoryRouter>,
  );

const image = (file: string) => document.querySelector<HTMLImageElement>(`img[src$="${file}"]`)!;
const ocean = () => ({
  shipWidth: image('ship.png').style.width,
  shipOpacity: image('ship.png').style.opacity,
  bottleOpacity: image('bottle.png').style.opacity,
});

const HOME_SCENE = { shipWidth: SHIP_WIDTH_HOME, shipOpacity: '1', bottleOpacity: '0' };
const ABOUT_SCENE = { shipWidth: SHIP_WIDTH_AWAY, shipOpacity: '0', bottleOpacity: '1' };
// Features, Tech stack and Crew keep the About sea, with the ship gone and no bottle
const COVERED_SCENE = { shipWidth: SHIP_WIDTH_AWAY, shipOpacity: '0', bottleOpacity: '0' };

const goTo = async (label: string, heading: string) => {
  fireEvent.click(within(screen.getByRole('navigation', { name: 'Sections' })).getByRole('button', { name: label }));
  await screen.findByRole('heading', { name: heading });
};

beforeEach(() => {
  motionPreference.reduced = true;
  motionPreference.listeners.clear();
  setUpOceanBrowser();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Landing page ocean with reduced motion', () => {
  it('shows the About scene straight after leaving the hero', async () => {
    renderLanding();
    await waitFor(() => expect(ocean()).toEqual(HOME_SCENE));

    fireEvent.click(screen.getByRole('button', { name: /how it works/i }));
    await screen.findByRole('heading', { name: SECTION_HEADINGS[1] });

    await waitFor(() => expect(ocean()).toEqual(ABOUT_SCENE));
  });

  it('shows the hero scene again when returning from About', async () => {
    renderLanding();
    fireEvent.click(screen.getByRole('button', { name: /how it works/i }));
    await screen.findByRole('heading', { name: SECTION_HEADINGS[1] });
    await waitFor(() => expect(ocean()).toEqual(ABOUT_SCENE));

    fireEvent.click(screen.getByRole('button', { name: 'ChatterRoom, back to the start' }));
    await screen.findByRole('heading', { level: 1, name: SECTION_HEADINGS[0] });

    await waitFor(() => expect(ocean()).toEqual(HOME_SCENE));
  });

  it('matches every section forwards and backwards', async () => {
    renderLanding();
    fireEvent.click(screen.getByRole('button', { name: /how it works/i }));
    await screen.findByRole('heading', { name: SECTION_HEADINGS[1] });

    const route: [string, number, typeof HOME_SCENE][] = [
      ['Features', 2, COVERED_SCENE],
      ['Tech stack', 3, COVERED_SCENE],
      ['Crew', 4, COVERED_SCENE],
      ['Tech stack', 3, COVERED_SCENE],
      ['Features', 2, COVERED_SCENE],
      ['About', 1, ABOUT_SCENE],
      ['Home', 0, HOME_SCENE],
    ];
    for (const [label, index, scene] of route) {
      await goTo(label, SECTION_HEADINGS[index]);
      await waitFor(() => expect(ocean()).toEqual(scene));
    }
  });

  it('stops drawing once the destination scene is shown', async () => {
    const frames = vi.spyOn(window, 'requestAnimationFrame');
    renderLanding();
    fireEvent.click(screen.getByRole('button', { name: /how it works/i }));
    await screen.findByRole('heading', { name: SECTION_HEADINGS[1] });
    await waitFor(() => expect(ocean()).toEqual(ABOUT_SCENE));

    const requested = frames.mock.calls.length;
    await new Promise((resolve) => setTimeout(resolve, 200));

    expect(frames.mock.calls.length).toBe(requested);
  });

  it('jumps to the destination scene when reduced motion is turned on mid-transition', async () => {
    motionPreference.reduced = false;
    renderLanding();
    fireEvent.click(screen.getByRole('button', { name: /how it works/i }));
    await new Promise((resolve) => setTimeout(resolve, 100));

    setReducedMotion(true);

    await waitFor(() => expect(ocean()).toEqual(ABOUT_SCENE), { timeout: 400 });
  });
});

describe('Landing page ocean with full motion', () => {
  it('glides the ship away gradually instead of jumping to the About scene', async () => {
    motionPreference.reduced = false;
    renderLanding();
    await waitFor(() => expect(ocean()).toEqual(HOME_SCENE));

    fireEvent.click(screen.getByRole('button', { name: /how it works/i }));
    await new Promise((resolve) => setTimeout(resolve, 400));

    const width = parseFloat(ocean().shipWidth);
    expect(width).toBeLessThan(parseFloat(SHIP_WIDTH_HOME));
    expect(width).toBeGreaterThan(parseFloat(SHIP_WIDTH_AWAY));
    await waitFor(() => expect(ocean()).toEqual(ABOUT_SCENE), { timeout: 3000 });
  });

  it('keeps animating after reduced motion is turned off again', async () => {
    renderLanding();
    await waitFor(() => expect(ocean()).toEqual(HOME_SCENE));

    setReducedMotion(false);
    fireEvent.click(screen.getByRole('button', { name: /how it works/i }));

    await waitFor(() => expect(parseFloat(ocean().shipWidth)).toBeLessThan(parseFloat(SHIP_WIDTH_HOME)), { timeout: 1500 });
    await waitFor(() => expect(ocean()).toEqual(ABOUT_SCENE), { timeout: 3000 });
  });
});
