import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TypingIndicator } from '../src/components/TypingIndicator';
import {
  REMOTE_TYPING_TIMEOUT_MS,
  TYPING_IDLE_TIMEOUT_MS,
  TYPING_THROTTLE_MS,
  createRemoteTypingTracker,
  createTypingController,
} from '../src/lib/typing';

describe('createTypingController', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('throttles typing emissions to at most once every 2s and clears after 3s idle', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));

    const events: boolean[] = [];
    const controller = createTypingController((isTyping) => events.push(isTyping));

    // First keystroke emits immediately
    controller.notifyActivity();
    expect(events).toEqual([true]);
    expect(controller.isActive()).toBe(true);

    // Rapid typing within 2s is throttled
    vi.advanceTimersByTime(500);
    controller.notifyActivity();
    vi.advanceTimersByTime(1_000);
    controller.notifyActivity();
    expect(events).toEqual([true]);

    // After 2s total since first emit, next keystroke re-emits
    vi.advanceTimersByTime(TYPING_THROTTLE_MS - 1_500);
    controller.notifyActivity();
    expect(events).toEqual([true, true]);

    // Stays active just before 3s idle timeout
    vi.advanceTimersByTime(TYPING_IDLE_TIMEOUT_MS - 1);
    expect(events).toEqual([true, true]);
    expect(controller.isActive()).toBe(true);

    // Clears automatically at 3s idle
    vi.advanceTimersByTime(1);
    expect(events).toEqual([true, true, false]);
    expect(controller.isActive()).toBe(false);
  });

  it('clears immediately on stop (e.g. message send) and allows immediate re-emit afterwards', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));

    const events: boolean[] = [];
    const controller = createTypingController((isTyping) => events.push(isTyping));

    controller.notifyActivity();
    expect(events).toEqual([true]);

    // Sending stops typing immediately and cancels the idle timer
    vi.advanceTimersByTime(400);
    controller.stop();
    expect(events).toEqual([true, false]);
    expect(controller.isActive()).toBe(false);

    // Calling stop again is a no-op
    controller.stop();
    expect(events).toEqual([true, false]);

    // Advancing past idle timeout does not fire a duplicate false
    vi.advanceTimersByTime(TYPING_IDLE_TIMEOUT_MS);
    expect(events).toEqual([true, false]);

    // Starting to type again immediately emits true
    controller.notifyActivity();
    expect(events).toEqual([true, false, true]);

    controller.dispose();
  });

  it('cancels pending timers on dispose without emitting', () => {
    vi.useFakeTimers();
    const onTypingChange = vi.fn();
    const controller = createTypingController(onTypingChange);

    controller.notifyActivity();
    expect(onTypingChange).toHaveBeenCalledTimes(1);

    controller.dispose();
    vi.advanceTimersByTime(TYPING_IDLE_TIMEOUT_MS * 2);
    expect(onTypingChange).toHaveBeenCalledTimes(1);
  });
});

describe('createRemoteTypingTracker', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('activates on remote typing, refreshes on keep-alive, and auto-clears after 3s idle', () => {
    vi.useFakeTimers();
    const states: boolean[] = [];
    const tracker = createRemoteTypingTracker((isTyping) => states.push(isTyping));

    tracker.handleTypingEvent(true);
    expect(states).toEqual([true]);

    // Keep-alive arrives at 2s and extends the 3s timeout
    vi.advanceTimersByTime(2_000);
    tracker.handleTypingEvent(true);
    expect(states).toEqual([true]);

    // At 4s (2s after keep-alive), still active
    vi.advanceTimersByTime(2_000);
    expect(states).toEqual([true]);

    // At 5s (3s after keep-alive), auto-clears
    vi.advanceTimersByTime(REMOTE_TYPING_TIMEOUT_MS - 2_000);
    expect(states).toEqual([true, false]);
  });

  it('clears immediately on explicit false or clear()', () => {
    vi.useFakeTimers();
    const states: boolean[] = [];
    const tracker = createRemoteTypingTracker((isTyping) => states.push(isTyping));

    tracker.handleTypingEvent(true);
    tracker.handleTypingEvent(false);
    expect(states).toEqual([true, false]);

    tracker.handleTypingEvent(true);
    tracker.clear();
    expect(states).toEqual([true, false, true, false]);

    // No stray timeout fires after clear
    vi.advanceTimersByTime(REMOTE_TYPING_TIMEOUT_MS);
    expect(states).toEqual([true, false, true, false]);
  });
});

describe('TypingIndicator', () => {
  it('renders nothing when no peer is typing', () => {
    const html = renderToStaticMarkup(
      React.createElement(TypingIndicator, { isTyping: false }),
    );
    expect(html).toBe('');
  });

  it('renders an accessible animated banner styled for light and dark pirate themes when typing', () => {
    const html = renderToStaticMarkup(
      React.createElement(TypingIndicator, { isTyping: true }),
    );

    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('Someone is typing…');
    expect(html).toContain('typing-dot');
    expect(html).toContain('bg-amber-600');
    expect(html).toContain('dark:bg-amber-400');
    expect(html).toContain('dark:bg-[#0F1724]/95');
  });

  it('supports a custom label', () => {
    const html = renderToStaticMarkup(
      React.createElement(TypingIndicator, {
        isTyping: true,
        label: 'A crewmate is typing…',
      }),
    );

    expect(html).toContain('A crewmate is typing…');
  });
});
