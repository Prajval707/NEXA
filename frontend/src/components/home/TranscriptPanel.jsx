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
        <div className="w-full rounded-xl bg-[#232750] border border-[#4FD1C5] px-4 py-2.5 text-sm text-[#4FD1C5]">
          <span className="font-semibold">Hearing:</span>{" "}
          <span className="italic">"{liveTranscript}"</span>
        </div>
      )}

      {showExchange && (
        <div className="w-full rounded-2xl bg-[#232750] border border-[rgba(244,245,255,0.14)] p-4 sm:p-5 flex flex-col gap-3 shadow-lg">
          {userText && (
            <div className="text-sm text-[#B8BDE0]">
              <span className="font-semibold text-[#4FD1C5]">You: </span>
              <span className="text-[#F4F5FF]">{userText}</span>
            </div>
          )}

          {userText && aiText && (
            <div className="h-px bg-[rgba(244,245,255,0.14)]" aria-hidden="true" />
          )}

          {aiText && (
            <div className="text-base text-[#F4F5FF] leading-relaxed">
              <span className="font-semibold text-[#818CF8]">
                {assistantName || "Assistant"}:{" "}
              </span>
              <span>{aiText}</span>
            </div>
          )}

          {actionLink && (
            <div className="mt-1 rounded-xl bg-[#171A3A] border border-[rgba(244,245,255,0.40)] px-3.5 py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wider text-[#B8BDE0]">
                  External Link
                </p>
                <p className="text-sm font-medium text-[#F4F5FF] truncate">
                  {actionLink.label}
                </p>
              </div>
              <a
                href={actionLink.url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#4FD1C5] hover:bg-[#3EC0B4] text-[#171A3A] text-sm font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4FD1C5]"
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
