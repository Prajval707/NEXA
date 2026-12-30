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
      className="w-full max-w-2xl mx-auto rounded-2xl bg-[#232750] border border-[rgba(244,245,255,0.14)] p-4 sm:p-5 flex flex-col gap-4"
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-[#FFB454]/15 border border-[#FFB454]/50 text-[#FFB454] flex items-center justify-center shrink-0 mt-0.5">
          <FiMic className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="text-sm text-[#B8BDE0] leading-relaxed">
          {isSupported ? (
            <>
              <p className="font-semibold text-[#F4F5FF]">
                How voice works
              </p>
              <p className="mt-0.5">
                Your microphone stays off until you tap{" "}
                <span className="text-[#F4F5FF] font-medium">Start Listening</span>.
                Your browser will ask for microphone permission, then say{" "}
                <span className="text-[#4FD1C5] font-medium">
                  "{assistantName || "Nexa"}"
                </span>{" "}
                followed by your request.
              </p>
            </>
          ) : (
            <>
              <p className="font-semibold text-[#FFB454]">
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

      <div className="h-px bg-[rgba(244,245,255,0.14)]" aria-hidden="true" />

      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#B8BDE0]">
          Try asking
        </p>
        <div className="flex flex-wrap gap-2">
          {EXAMPLE_COMMANDS.map((example) => (
            <button
              key={example}
              type="button"
              disabled={isProcessing}
              onClick={() => onSelectExample(example)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#171A3A] hover:bg-[#2C3163] text-[#F4F5FF] text-xs sm:text-sm border border-[rgba(244,245,255,0.40)] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4FD1C5]"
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
