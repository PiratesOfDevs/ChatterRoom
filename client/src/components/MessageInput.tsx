import React, { useEffect, useRef, useState } from 'react';
import {
  TYPING_IDLE_TIMEOUT_MS,
  TYPING_THROTTLE_MS,
  createTypingController,
  type TypingController,
} from '../lib/typing';

export { TYPING_IDLE_TIMEOUT_MS, TYPING_THROTTLE_MS, createTypingController };

export const DEFAULT_MAX_LENGTH = 2000;
const MAX_TEXTAREA_HEIGHT_PX = 144; // ~6 lines

export interface MessageInputProps {
  onSend: (message: string) => void;
  onTypingChange?: (isTyping: boolean) => void;
  disabled?: boolean;
  isEncrypted?: boolean;
  maxLength?: number;
  placeholder?: string;
}

/**
 * Determines whether a keydown event should submit the message.
 * - Enter (without Shift and not composing via IME) -> submit
 * - Shift+Enter -> insert a newline
 */
export const shouldSubmitOnKeyDown = (event: {
  key: string;
  shiftKey: boolean;
  isComposing?: boolean;
}): boolean => {
  return event.key === 'Enter' && !event.shiftKey && !event.isComposing;
};

/**
 * Returns whether the current input can be sent.
 */
export const canSendMessage = (
  text: string,
  disabled: boolean,
  maxLength: number,
): boolean => {
  const trimmed = text.trim();
  return !disabled && trimmed.length > 0 && text.length <= maxLength;
};

/**
 * Message input bar with encryption indicator, multi-line Shift+Enter support,
 * Enter-to-send, character limit counter, and disabled state when empty.
 */
export const MessageInput: React.FC<MessageInputProps> = ({
  onSend,
  onTypingChange,
  disabled = false,
  isEncrypted = true,
  maxLength = DEFAULT_MAX_LENGTH,
  placeholder = 'Send a message across the deck…',
}) => {
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const onTypingChangeRef = useRef(onTypingChange);
  const typingControllerRef = useRef<TypingController | null>(null);

  useEffect(() => {
    onTypingChangeRef.current = onTypingChange;
  }, [onTypingChange]);

  useEffect(() => {
    const controller = createTypingController((isTyping) => {
      onTypingChangeRef.current?.(isTyping);
    });
    typingControllerRef.current = controller;
    return () => {
      controller.stop();
      controller.dispose();
      typingControllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (disabled) {
      typingControllerRef.current?.stop();
    }
  }, [disabled]);

  const canSend = canSendMessage(text, disabled, maxLength);
  const charCount = text.length;
  const isNearLimit = maxLength > 0 && charCount >= Math.floor(maxLength * 0.9);
  const isAtLimit = maxLength > 0 && charCount >= maxLength;

  const resizeTextarea = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT_PX)}px`;
  };

  const submitMessage = () => {
    if (!canSend) return;
    typingControllerRef.current?.stop();
    onSend(text.trim());
    setText('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    submitMessage();
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const nextValue = e.target.value;
    setText(nextValue);
    resizeTextarea(e.target);

    if (!disabled && nextValue.trim().length > 0) {
      typingControllerRef.current?.notifyActivity();
    } else {
      typingControllerRef.current?.stop();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      shouldSubmitOnKeyDown({
        key: e.key,
        shiftKey: e.shiftKey,
        isComposing: e.nativeEvent.isComposing,
      })
    ) {
      e.preventDefault();
      submitMessage();
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="chat-message-input border-t border-slate-300 bg-white p-3 transition-colors duration-300 dark:border-amber-500/20 dark:bg-[#131C2B] sm:p-4"
    >
      <div className="mx-auto flex max-w-3xl items-end gap-2">
        <div className="flex min-w-0 flex-1 items-end gap-2 rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 transition-all duration-200 focus-within:border-amber-500 focus-within:ring-2 focus-within:ring-amber-500/40 dark:border-slate-700 dark:bg-[#0B111A] dark:focus-within:border-amber-400 dark:focus-within:ring-amber-400/40 sm:px-4">
          <span
            role="img"
            aria-label={isEncrypted ? 'End-to-end encrypted' : 'Encryption initializing'}
            title={isEncrypted ? 'End-to-end encrypted' : 'Encryption initializing…'}
            className={`mb-0.5 select-none text-base leading-6 ${
              isEncrypted
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-amber-600 dark:text-amber-400'
            }`}
          >
            {isEncrypted ? '🔒' : '⏳'}
          </span>

          <textarea
            ref={textareaRef}
            rows={1}
            value={text}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            maxLength={maxLength}
            placeholder={placeholder}
            disabled={disabled}
            aria-label="Message input"
            className="max-h-36 min-w-0 flex-1 resize-none bg-transparent text-base leading-6 text-slate-900 placeholder-slate-500 outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-100 dark:placeholder-slate-400"
          />
        </div>

        <button
          type="submit"
          disabled={!canSend}
          className="min-h-11 shrink-0 rounded-lg bg-amber-500 px-4 py-2 font-semibold text-[#0B111A] transition-all duration-200 hover:bg-amber-400 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 disabled:cursor-not-allowed disabled:opacity-50 sm:px-6"
        >
          Send
        </button>
      </div>

      <div className="mx-auto mt-1.5 flex max-w-3xl items-center justify-between px-1 text-xs text-slate-500 dark:text-slate-400">
        <span className="hidden sm:inline">
          Press{' '}
          <kbd className="rounded bg-slate-200 px-1 py-0.5 text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            Enter
          </kbd>{' '}
          to send,{' '}
          <kbd className="rounded bg-slate-200 px-1 py-0.5 text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            Shift+Enter
          </kbd>{' '}
          for a new line
        </span>
        <span
          aria-live="polite"
          className={`ml-auto tabular-nums ${
            isAtLimit
              ? 'font-medium text-red-600 dark:text-red-400'
              : isNearLimit
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {charCount}/{maxLength}
        </span>
      </div>
    </form>
  );
};
