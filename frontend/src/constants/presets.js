import image1 from "../assets/image1.webp";
import image2 from "../assets/image2.webp";
import image3 from "../assets/authBg.webp";
import image4 from "../assets/image4.webp";
import image5 from "../assets/image5.webp";
import image6 from "../assets/image6.webp";
import image7 from "../assets/image7.webp";

export const PRESET_AVATARS = [
  { key: "preset:1", src: image1, label: "Preset 1", matchers: ["image1"] },
  { key: "preset:2", src: image2, label: "Preset 2", matchers: ["image2"] },
  { key: "preset:3", src: image3, label: "Preset 3", matchers: ["authBg"] },
  { key: "preset:4", src: image4, label: "Preset 4", matchers: ["image4"] },
  { key: "preset:5", src: image5, label: "Preset 5", matchers: ["image5"] },
  { key: "preset:6", src: image6, label: "Preset 6", matchers: ["image6"] },
  { key: "preset:7", src: image7, label: "Preset 7", matchers: ["image7"] },
];

export const DEFAULT_AVATAR = image1;

export function normalizePresetKey(value) {
  if (!value || typeof value !== "string") return null;
  const exact = PRESET_AVATARS.find((p) => p.key === value);
  if (exact) return exact.key;

  const legacy = PRESET_AVATARS.find((p) =>
    p.matchers.some((m) => value.includes(`/${m}`) || value === m)
  );
  return legacy ? legacy.key : null;
}

export function resolveAssistantImage(value) {
  if (!value || value === "input") return DEFAULT_AVATAR;
  const presetKey = normalizePresetKey(value);
  if (presetKey) {
    const preset = PRESET_AVATARS.find((p) => p.key === presetKey);
    return preset ? preset.src : DEFAULT_AVATAR;
  }
  return value;
}

export function handleAvatarError(e) {
  e.currentTarget.onerror = null;
  e.currentTarget.src = DEFAULT_AVATAR;
}
