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
      ringClass: "border-[#FFB454] shadow-[0_0_24px_rgba(255,180,84,0.28)]",
      badgeClass: "bg-[#FFB454]/15 text-[#FFB454] border-[#FFB454]/60",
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
        ringClass: "border-[#4FD1C5] shadow-[0_0_28px_rgba(79,209,197,0.30)]",
        badgeClass: "bg-[#4FD1C5]/15 text-[#4FD1C5] border-[#4FD1C5]/60",
        pulse: false,
        breathe: true,
        Icon: FiMic,
      };
    case "hearing":
      return {
        key: "hearing",
        label: "Hearing...",
        ringClass: "border-[#4FD1C5] shadow-[0_0_36px_rgba(79,209,197,0.50)]",
        badgeClass: "bg-[#4FD1C5] text-[#171A3A] border-[#4FD1C5]",
        pulse: true,
        breathe: false,
        Icon: FiMic,
      };
    case "thinking":
      return {
        key: "thinking",
        label: "Thinking...",
        ringClass: "border-[#818CF8] shadow-[0_0_30px_rgba(129,140,248,0.45)]",
        badgeClass: "bg-[#4F46E5] text-[#F4F5FF] border-[#818CF8]/70",
        pulse: false,
        breathe: true,
        Icon: FiLoader,
      };
    case "speaking":
      return {
        key: "speaking",
        label: "Speaking",
        ringClass: "border-[#4FD1C5] shadow-[0_0_32px_rgba(79,209,197,0.45)]",
        badgeClass: "bg-[#4FD1C5]/20 text-[#4FD1C5] border-[#4FD1C5]",
        pulse: true,
        breathe: false,
        Icon: FiVolume2,
      };
    case "error":
      return {
        key: "error",
        label: getErrorBadgeLabel(voiceError, isSupported),
        ringClass: "border-[#FFB454] shadow-[0_0_24px_rgba(255,180,84,0.30)]",
        badgeClass: "bg-[#FFB454]/15 text-[#FFB454] border-[#FFB454]/60",
        pulse: false,
        breathe: false,
        Icon: FiAlertTriangle,
      };
    case "off":
    default:
      return {
        key: "off",
        label: "Voice Off",
        ringClass: "border-[rgba(244,245,255,0.40)] shadow-[0_12px_32px_rgba(0,0,0,0.35)]",
        badgeClass: "bg-[#232750] text-[#B8BDE0] border-[rgba(244,245,255,0.40)]",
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
            className="absolute inset-[-8px] rounded-full border-2 border-[#4FD1C5]/60 animate-nexa-pulse-ring pointer-events-none"
          />
        )}
        <div
          className={`relative w-28 h-28 sm:w-36 sm:h-36 lg:w-44 lg:h-44 rounded-full border-4 overflow-hidden bg-[#232750] transition-colors ${meta.ringClass} ${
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
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F5FF]">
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
