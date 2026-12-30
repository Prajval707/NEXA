import React from "react";
import { FiUser, FiVolume2, FiSquare } from "react-icons/fi";
import { handleAvatarError, resolveAssistantImage } from "../../constants/presets";
import Button from "../ui/Button";

const AssistantPreviewCard = ({
  previewUrl,
  hasAvatar,
  assistantName,
  voiceName,
  voiceRate,
  isSpeaking,
  speechSupported,
  onTestVoice,
  onStopVoice,
}) => {
  const displayName = assistantName.trim() || "Your Assistant";
  const rateLabel = `${Number(voiceRate || 1).toFixed(1)}x`;

  return (
    <aside
      aria-label="Live assistant preview"
      className="w-full rounded-2xl bg-[#232750] border border-[rgba(244,245,255,0.14)] p-4 sm:p-6 shadow-xl"
    >
      <p className="text-xs font-semibold uppercase tracking-wider text-[#B8BDE0] mb-3 lg:text-center">
        Live Preview
      </p>

      <div className="flex items-center gap-4 lg:flex-col lg:text-center">
        <div
          className={`w-16 h-16 sm:w-20 sm:h-20 lg:w-32 lg:h-32 rounded-full overflow-hidden shrink-0 flex items-center justify-center bg-[#171A3A] border-2 ${
            hasAvatar
              ? "border-[#4FD1C5] shadow-[0_0_24px_rgba(79,209,197,0.25)]"
              : "border-dashed border-[#FFB454]"
          }`}
        >
          {hasAvatar ? (
            <img
              src={resolveAssistantImage(previewUrl)}
              onError={handleAvatarError}
              alt={`${displayName} preview`}
              className="w-full h-full object-cover"
            />
          ) : (
            <FiUser className="w-7 h-7 lg:w-10 lg:h-10 text-[#FFB454]" aria-hidden="true" />
          )}
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-1 lg:items-center">
          <h2 className="text-lg sm:text-xl font-bold text-[#F4F5FF] truncate max-w-full">
            {displayName}
          </h2>
          <p className="text-xs sm:text-sm text-[#B8BDE0] truncate max-w-full">
            Wake word:{" "}
            <span className="text-[#4FD1C5] font-medium">
              "{assistantName.trim() || "Nexa"}"
            </span>
          </p>
          <p className="hidden lg:block text-xs text-[#B8BDE0]/90 truncate max-w-full mt-1">
            {voiceName || "Default Device Voice"} · {rateLabel}
          </p>
        </div>

        <div className="shrink-0 lg:w-full lg:pt-2">
          <Button
            type="button"
            variant={isSpeaking ? "attention" : "secondary"}
            size="sm"
            disabled={!speechSupported}
            onClick={isSpeaking ? onStopVoice : onTestVoice}
            className="lg:w-full lg:min-h-[44px]"
          >
            {isSpeaking ? (
              <>
                <FiSquare className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <FiVolume2 className="w-4 h-4" aria-hidden="true" />
                <span>Test Voice</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </aside>
  );
};

export default AssistantPreviewCard;
