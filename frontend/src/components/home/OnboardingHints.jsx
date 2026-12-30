import React from "react";
import { FiMic } from "react-icons/fi";

const EXAMPLE_COMMANDS = [
  "What's the weather in Mumbai?",
  "What time is it?",
  "Search React 19 on Google",
  "Open YouTube",
];

const OnboardingHints = ({
  assistantName,
  isSupported,
  isProcessing,
  onSelectExample,
}) => {
  return (
    <section
      aria-label="Getting started"
      className="w-full max-w-2xl mx-auto rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 sm:p-5 flex flex-col gap-4"
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-control)] text-[var(--text-primary)] flex items-center justify-center shrink-0 mt-0.5">
          <FiMic className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="text-sm text-[var(--text-secondary)] leading-relaxed">
          {isSupported ? (
            <>
              <p className="font-semibold text-[var(--text-primary)]">
                How voice works
              </p>
              <p className="mt-0.5">
                Your microphone stays off until you tap{" "}
                <span className="text-[var(--text-primary)] font-medium">Start Listening</span>.
                Your browser will ask for microphone permission, then say{" "}
                <span className="text-[var(--text-primary)] font-semibold">
                  "{assistantName || "Nexa"}"
                </span>{" "}
                followed by your request.
              </p>
            </>
          ) : (
            <>
              <p className="font-semibold text-[var(--text-primary)]">
                Voice is unavailable in this browser
              </p>
              <p className="mt-0.5">
                Speech recognition requires Chrome, Edge, or another supported
                browser. You can still type commands below or tap an example.
              </p>
            </>
          )}
        </div>
      </div>

      <div className="h-px bg-[var(--border-subtle)]" aria-hidden="true" />

      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          Try asking
        </p>
        <div className="flex flex-wrap gap-2">
          {EXAMPLE_COMMANDS.map((example) => (
            <button
              key={example}
              type="button"
              disabled={isProcessing}
              onClick={() => onSelectExample(example)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[var(--bg-canvas)] hover:bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] text-xs sm:text-sm border border-[var(--border-control)] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring-focus)]"
            >
              {example}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

export default OnboardingHints;
