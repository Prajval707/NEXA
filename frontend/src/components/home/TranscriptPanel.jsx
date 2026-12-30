import React from "react";
import { FiExternalLink } from "react-icons/fi";

const TranscriptPanel = ({
  assistantName,
  voiceState,
  liveTranscript,
  userText,
  aiText,
  actionLink,
}) => {
  const showLive = voiceState === "hearing" && Boolean(liveTranscript);
  const showExchange = Boolean(userText || aiText || actionLink);

  if (!showLive && !showExchange) {
    return null;
  }

  return (
    <section
      aria-label="Conversation transcript"
      aria-live="polite"
      className="w-full max-w-2xl mx-auto flex flex-col gap-3"
    >
      {showLive && (
        <div className="w-full rounded-xl bg-[var(--bg-surface)] border-2 border-[var(--text-primary)] px-4 py-2.5 text-sm text-[var(--text-primary)]">
          <span className="font-semibold">Hearing:</span>{" "}
          <span className="italic">"{liveTranscript}"</span>
        </div>
      )}

      {showExchange && (
        <div className="w-full rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 sm:p-5 flex flex-col gap-3 shadow-sm">
          {userText && (
            <div className="text-sm text-[var(--text-secondary)]">
              <span className="font-semibold text-[var(--text-primary)]">You: </span>
              <span className="text-[var(--text-primary)]">{userText}</span>
            </div>
          )}

          {userText && aiText && (
            <div className="h-px bg-[var(--border-subtle)]" aria-hidden="true" />
          )}

          {aiText && (
            <div className="text-base text-[var(--text-primary)] leading-relaxed">
              <span className="font-semibold text-[var(--text-secondary)]">
                {assistantName || "Assistant"}:{" "}
              </span>
              <span>{aiText}</span>
            </div>
          )}

          {actionLink && (
            <div className="mt-1 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-control)] px-3.5 py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                  External Link
                </p>
                <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                  {actionLink.label}
                </p>
              </div>
              <a
                href={actionLink.url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--accent-solid)] hover:bg-[var(--accent-solid-hover)] text-[var(--accent-solid-ink)] text-sm font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring-focus)]"
              >
                <span>Open</span>
                <FiExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default TranscriptPanel;
