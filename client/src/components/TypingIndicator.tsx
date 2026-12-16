import React from 'react';

export interface TypingIndicatorProps {
  /** Whether a remote peer is currently typing. */
  isTyping: boolean;
  /** Accessible status label displayed in the banner. */
  label?: string;
}

/**
 * Subtle animated status banner displayed above MessageInput when a peer is composing a message.
 * Styled for both light and dark pirate themes and respects `prefers-reduced-motion`.
 */
export const TypingIndicator: React.FC<TypingIndicatorProps> = ({
  isTyping,
  label = 'Someone is typing…',
}) => {
  if (!isTyping) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="border-t border-slate-200/80 bg-slate-100/95 px-3 py-1.5 text-xs text-slate-600 transition-colors duration-300 dark:border-amber-500/15 dark:bg-[#0F1724]/95 dark:text-amber-200/80 sm:px-4"
    >
      <div className="mx-auto flex max-w-3xl items-center gap-2">
        <span aria-hidden="true" className="inline-flex items-center gap-1">
          <span className="typing-dot h-1.5 w-1.5 rounded-full bg-amber-600 dark:bg-amber-400" />
          <span className="typing-dot typing-dot-2 h-1.5 w-1.5 rounded-full bg-amber-600 dark:bg-amber-400" />
          <span className="typing-dot typing-dot-3 h-1.5 w-1.5 rounded-full bg-amber-600 dark:bg-amber-400" />
        </span>
        <span className="font-medium tracking-wide">{label}</span>
      </div>
    </div>
  );
};
