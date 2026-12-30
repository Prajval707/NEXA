import React from "react";
import { FiAlertTriangle, FiLoader, FiMic, FiMicOff, FiVolume2 } from "react-icons/fi";
import { handleAvatarError, resolveAssistantImage } from "../../constants/presets";

function getErrorBadgeLabel(voiceError, isSupported) {
  if (!isSupported) return "Voice Unsupported";
  const msg = (voiceError || "").toLowerCase();
  if (msg.includes("permission") || msg.includes("denied") || msg.includes("allow mic")) {
    return "Mic Permission Denied";
  }
  if (msg.includes("no microphone") || msg.includes("no mic")) {
    return "No Microphone Found";
  }
  if (msg.includes("network")) {
    return "Voice Network Error";
  }
  return "Voice Error";
}

function getStateMeta(voiceState, assistantName, voiceError, isSupported) {
  if (!isSupported && voiceState === "off") {
    return {
      key: "error",
      label: "Voice Unsupported",
      ringClass: "border-[var(--accent-attention)] shadow-[0_0_24px_var(--accent-attention-bg)]",
      badgeClass: "bg-[var(--accent-attention-bg)] text-[var(--accent-attention)] border-[var(--accent-attention)]",
      pulse: false,
      breathe: false,
      Icon: FiAlertTriangle,
    };
  }

  switch (voiceState) {
    case "waiting":
      return {
        key: "waiting",
        label: assistantName ? `Waiting for "${assistantName}"` : "Waiting for wake word",
        ringClass: "border-[var(--accent-listening)] shadow-[0_0_28px_var(--accent-listening-bg)]",
        badgeClass: "bg-[var(--accent-listening-bg)] text-[var(--accent-listening)] border-[var(--accent-listening)]",
        pulse: false,
        breathe: true,
        Icon: FiMic,
      };
    case "hearing":
      return {
        key: "hearing",
        label: "Hearing...",
        ringClass: "border-[var(--accent-listening)] ring-4 ring-[var(--accent-listening-bg)]",
        badgeClass: "bg-[var(--accent-listening)] text-[#09090b] border-[var(--accent-listening)]",
        pulse: true,
        breathe: false,
        Icon: FiMic,
      };
    case "thinking":
      return {
        key: "thinking",
        label: "Thinking...",
        ringClass: "border-[var(--accent-thinking)] shadow-[0_0_28px_var(--accent-thinking-bg)]",
        badgeClass: "bg-[var(--accent-thinking-bg)] text-[var(--accent-thinking)] border-[var(--accent-thinking)]",
        pulse: false,
        breathe: true,
        Icon: FiLoader,
      };
    case "speaking":
      return {
        key: "speaking",
        label: "Speaking",
        ringClass: "border-[var(--accent-thinking)] ring-4 ring-[var(--accent-thinking-bg)]",
        badgeClass: "bg-[var(--accent-thinking)] text-white border-[var(--accent-thinking)]",
        pulse: true,
        breathe: false,
        Icon: FiVolume2,
      };
    case "error":
      return {
        key: "error",
        label: getErrorBadgeLabel(voiceError, isSupported),
        ringClass: "border-[var(--accent-attention)] shadow-[0_0_24px_var(--accent-attention-bg)]",
        badgeClass: "bg-[var(--accent-attention-bg)] text-[var(--accent-attention)] border-[var(--accent-attention)]",
        pulse: false,
        breathe: false,
        Icon: FiAlertTriangle,
      };
    case "off":
    default:
      return {
        key: "off",
        label: "Voice Off",
        ringClass: "border-[var(--border-control)] shadow-lg",
        badgeClass: "bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-control)]",
        pulse: false,
        breathe: false,
        Icon: FiMicOff,
      };
  }
}

const VoiceAvatar = ({
  assistantImage,
  assistantName,
  voiceState,
  voiceError,
  isSupported,
}) => {
  const meta = getStateMeta(voiceState, assistantName, voiceError, isSupported);
  const StateIcon = meta.Icon;

  return (
    <section
      aria-label="Assistant status"
      className="flex flex-col items-center text-center gap-3"
    >
      <div className="relative flex items-center justify-center">
        {meta.pulse && (
          <span
            aria-hidden="true"
            className="absolute inset-[-8px] rounded-full border-2 border-[var(--text-primary)]/50 animate-nexa-pulse-ring pointer-events-none"
          />
        )}
        <div
          className={`relative w-28 h-28 sm:w-36 sm:h-36 lg:w-44 lg:h-44 rounded-full border-4 overflow-hidden bg-[var(--bg-surface)] transition-colors ${meta.ringClass} ${
            meta.breathe ? "animate-nexa-breathe" : ""
          }`}
        >
          <img
            src={resolveAssistantImage(assistantImage)}
            onError={handleAvatarError}
            alt={assistantName ? `${assistantName} avatar` : "Assistant avatar"}
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="flex flex-col items-center gap-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          {assistantName || "NEXA Assistant"}
        </h1>

        <div
          aria-live="polite"
          className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold uppercase tracking-wider ${meta.badgeClass}`}
        >
          <StateIcon
            className={`w-3.5 h-3.5 ${
              meta.key === "thinking" ? "animate-spin" : ""
            }`}
            aria-hidden="true"
          />
          <span>{meta.label}</span>
        </div>
      </div>
    </section>
  );
};

export default VoiceAvatar;
