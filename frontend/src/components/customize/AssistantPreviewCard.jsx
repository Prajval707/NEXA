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
      className="w-full rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 sm:p-5 shadow-sm"
    >
      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-3">
        Live Preview
      </p>

      <div className="flex items-center gap-4">
        <div
          className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden shrink-0 flex items-center justify-center bg-[var(--bg-canvas)] border-2 ${
            hasAvatar
              ? "border-[var(--text-primary)] shadow-[0_0_24px_var(--shadow-ring)]"
              : "border-dashed border-[var(--text-primary)]"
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
            <FiUser className="w-7 h-7 text-[var(--text-primary)]" aria-hidden="true" />
          )}
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-0.5">
          <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] truncate max-w-full">
            {displayName}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] truncate max-w-full">
            Wake word:{" "}
            <span className="text-[var(--text-primary)] font-semibold">
              "{assistantName.trim() || "Nexa"}"
            </span>
          </p>
          <p className="text-xs text-[var(--text-secondary)] truncate max-w-full">
            {voiceName || "Default Device Voice"} · {rateLabel}
          </p>
        </div>

        <div className="shrink-0">
          <Button
            type="button"
            variant={isSpeaking ? "attention" : "secondary"}
            size="sm"
            disabled={!speechSupported}
            onClick={isSpeaking ? onStopVoice : onTestVoice}
            className="min-h-[44px]"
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
