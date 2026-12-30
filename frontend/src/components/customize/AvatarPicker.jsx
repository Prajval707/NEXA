import React, { useRef } from "react";
import { FiCheck, FiUpload } from "react-icons/fi";
import { handleAvatarError, PRESET_AVATARS } from "../../constants/presets";
import AlertBanner from "../ui/AlertBanner";

const AvatarPicker = ({
  selectedValue,
  customPreviewUrl,
  uploadError,
  onSelectPreset,
  onFileSelected,
}) => {
  const fileInputRef = useRef(null);
  const isCustomSelected =
    selectedValue === "upload" ||
    Boolean(
      selectedValue &&
        !PRESET_AVATARS.some((preset) => preset.key === selectedValue) &&
        customPreviewUrl
    );

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-sm font-semibold text-[var(--text-primary)]">
        1. Choose an Avatar
      </legend>

      <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
        {PRESET_AVATARS.map((preset) => {
          const isSelected = selectedValue === preset.key;
          return (
            <button
              key={preset.key}
              type="button"
              onClick={() => onSelectPreset(preset.key)}
              aria-pressed={isSelected}
              aria-label={`Select ${preset.label}`}
              className={`relative aspect-square rounded-2xl overflow-hidden bg-[var(--bg-canvas)] border-2 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring-focus)] ${
                isSelected
                  ? "border-[var(--text-primary)] ring-2 ring-[var(--shadow-ring)] shadow-md"
                  : "border-[var(--border-control)] hover:border-[var(--text-primary)]"
              }`}
            >
              <img
                src={preset.src}
                alt={preset.label}
                className="w-full h-full object-cover"
              />
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[var(--accent-solid)] text-[var(--accent-solid-ink)] flex items-center justify-center shadow"
                >
                  <FiCheck className="w-3.5 h-3.5 stroke-[3]" />
                </span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          aria-pressed={isCustomSelected}
          aria-label={
            customPreviewUrl
              ? "Replace uploaded custom avatar"
              : "Upload custom avatar image"
          }
          className={`relative aspect-square rounded-2xl overflow-hidden bg-[var(--bg-canvas)] border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring-focus)] ${
            isCustomSelected
              ? "border-[var(--text-primary)] ring-2 ring-[var(--shadow-ring)] shadow-md"
              : "border-[var(--border-control)] hover:border-[var(--text-primary)]"
          }`}
        >
          {customPreviewUrl ? (
            <>
              <img
                src={customPreviewUrl}
                alt="Custom uploaded avatar"
                onError={handleAvatarError}
                className="w-full h-full object-cover"
              />
              <span className="absolute inset-x-1.5 bottom-1.5 rounded-lg bg-[var(--accent-solid)]/85 px-1.5 py-0.5 text-[11px] font-medium text-[var(--accent-solid-ink)] text-center">
                Change
              </span>
              {isCustomSelected && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[var(--accent-solid)] text-[var(--accent-solid-ink)] flex items-center justify-center shadow"
                >
                  <FiCheck className="w-3.5 h-3.5 stroke-[3]" />
                </span>
              )}
            </>
          ) : (
            <>
              <FiUpload className="w-5 h-5 text-[var(--text-primary)]" aria-hidden="true" />
              <span className="text-xs font-medium text-[var(--text-primary)]">Upload</span>
            </>
          )}
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={onFileSelected}
        />
      </div>

      <p className="text-xs text-[var(--text-secondary)]">
        Pick a preset or upload an image file (max 5 MB).
      </p>

      {uploadError && <AlertBanner variant="error">{uploadError}</AlertBanner>}
    </fieldset>
  );
};

export default AvatarPicker;
