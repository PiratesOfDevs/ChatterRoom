import { vi } from 'vitest';

/**
 * Browser features the landing page uses that jsdom does not provide.
 * Media queries are evaluated against the size passed in, so a test can pick a desktop or phone screen.
 */
export const setUpLandingBrowser = ({ width, height }: { width: number; height: number }) => {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });

  const matches = (query: string) => {
    // Reduced motion skips the transition waits, so section changes finish straight away
    if (query.includes('prefers-reduced-motion: reduce')) return true;
    return query.split(' and ').every((part) => {
      const rule = part.match(/\((min|max)-(width|height):\s*(\d+)px\)/);
      if (!rule) return true;
      const [, edge, side, px] = rule;
      const size = side === 'width' ? width : height;
      return edge === 'min' ? size >= Number(px) : size <= Number(px);
    });
  };
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: matches(query),
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));

  class NoopObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }
  vi.stubGlobal('ResizeObserver', NoopObserver);
  vi.stubGlobal('IntersectionObserver', NoopObserver);

  // Web Animations: every animation counts as already finished
  const finishedAnimation = () => ({ finished: Promise.resolve(), cancel: vi.fn(), play: vi.fn(), pause: vi.fn() });
  Element.prototype.animate = vi.fn(finishedAnimation) as unknown as Element['animate'];
  Element.prototype.getAnimations = vi.fn(() => []);
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  
  // No canvas in jsdom: the ocean background skips drawing when it gets no context
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as unknown as HTMLCanvasElement['getContext'];
};
