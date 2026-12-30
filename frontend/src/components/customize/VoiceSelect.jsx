import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  FiCheck,
  FiChevronDown,
  FiSearch,
  FiVolume2,
  FiX,
} from "react-icons/fi";
import { formatVoiceDisplay } from "../../utils/speechVoice";

const VoiceSelect = ({
  id = "voice-select",
  labelId,
  voices = [],
  value = "",
  fallbackVoice = null,
  disabled = false,
  isSpeaking = false,
  onChange,
  onPreviewVoice,
  onStopVoice,
}) => {
  const generatedId = useId();
  const listboxId = `${id}-listbox-${generatedId}`;

  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const searchInputRef = useRef(null);
  const optionRefs = useRef([]);

  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [regionFilter, setRegionFilter] = useState("ALL");
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [previewingValue, setPreviewingValue] = useState(null);

  const formattedVoices = useMemo(
    () =>
      voices.map((voice) => ({
        value: voice.name,
        ...formatVoiceDisplay(voice),
      })),
    [voices]
  );

  const fallbackMeta = useMemo(
    () => (fallbackVoice ? formatVoiceDisplay(fallbackVoice) : null),
    [fallbackVoice]
  );

  const availableRegions = useMemo(() => {
    const seen = new Map();
    for (const voice of formattedVoices) {
      if (!seen.has(voice.regionCode)) {
        seen.set(voice.regionCode, voice.regionLabel);
      }
    }
    return Array.from(seen.entries()).map(([code, label]) => ({
      code,
      label,
    }));
  }, [formattedVoices]);

  const isSelectedUnavailable = Boolean(
    value && !formattedVoices.some((voice) => voice.value === value)
  );

  const selectedMeta = useMemo(() => {
    if (!value) {
      return {
        displayName: "Default Device Voice",
        subtitle: fallbackMeta
          ? `Recommended · ${fallbackMeta.displayName}`
          : "System English voice",
        badge: fallbackMeta ? fallbackMeta.regionLabel : "Auto",
        unavailable: false,
      };
    }

    const matched = formattedVoices.find((voice) => voice.value === value);
    if (matched) {
      return {
        displayName: matched.displayName,
        subtitle: `${matched.lang} · ${matched.sourceTag}`,
        badge: matched.regionLabel,
        unavailable: false,
      };
    }

    return {
      displayName: value,
      subtitle: "Unavailable on this device",
      badge: "Unavailable",
      unavailable: true,
    };
  }, [fallbackMeta, formattedVoices, value]);

  const allOptions = useMemo(() => {
    const base = [
      {
        value: "",
        displayName: "Default Device Voice",
        lang: fallbackMeta ? fallbackMeta.lang : "en-US",
        regionCode: "AUTO",
        regionLabel: fallbackMeta ? fallbackMeta.regionLabel : "Auto",
        sourceTag: "Recommended",
        subtitle: fallbackMeta
          ? `Uses ${fallbackMeta.displayName} on this device`
          : "Automatic system English voice",
        isDefaultOption: true,
      },
      ...formattedVoices.map((voice) => ({
        ...voice,
        subtitle: `${voice.lang} · ${voice.sourceTag}`,
        isDefaultOption: false,
      })),
    ];

    if (isSelectedUnavailable) {
      base.splice(1, 0, {
        value,
        displayName: value,
        lang: "",
        regionCode: "UNAVAILABLE",
        regionLabel: "Unavailable",
        sourceTag: "Missing",
        subtitle: "Saved on another device",
        isDefaultOption: false,
        isUnavailableOption: true,
      });
    }

    return base;
  }, [fallbackMeta, formattedVoices, isSelectedUnavailable, value]);

  const filteredOptions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return allOptions.filter((option) => {
      if (option.isDefaultOption) {
        return !query;
      }
      if (regionFilter !== "ALL" && option.regionCode !== regionFilter) {
        return false;
      }
      if (!query) return true;
      return (
        option.displayName.toLowerCase().includes(query) ||
        option.name?.toLowerCase().includes(query) ||
        option.lang.toLowerCase().includes(query) ||
        option.regionLabel.toLowerCase().includes(query) ||
        option.sourceTag.toLowerCase().includes(query)
      );
    });
  }, [allOptions, regionFilter, searchQuery]);

  const showToolbar = formattedVoices.length > 5 || availableRegions.length > 1;

  const closeMenu = ({ restoreFocus = false } = {}) => {
    setIsOpen(false);
    setSearchQuery("");
    setRegionFilter("ALL");
    setPreviewingValue(null);
    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  };

  const openMenu = () => {
    if (disabled) return;
    const selectedIdx = allOptions.findIndex((opt) => opt.value === value);
    setHighlightedIndex(selectedIdx >= 0 ? selectedIdx : 0);
    setIsOpen(true);
  };

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        closeMenu({ restoreFocus: false });
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    if (showToolbar && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen, showToolbar]);

  const safeHighlightIndex =
    filteredOptions.length === 0
      ? -1
      : Math.min(highlightedIndex, filteredOptions.length - 1);

  useEffect(() => {
    if (!isOpen || safeHighlightIndex < 0) return;
    const activeNode = optionRefs.current[safeHighlightIndex];
    if (activeNode && typeof activeNode.scrollIntoView === "function") {
      activeNode.scrollIntoView({ block: "nearest" });
    }
  }, [isOpen, safeHighlightIndex]);

  const handleSelectOption = (optionValue) => {
    onChange?.(optionValue);
    closeMenu({ restoreFocus: true });
  };

  const activePreviewValue = isSpeaking ? previewingValue : null;

  const handlePreviewClick = (event, optionValue) => {
    event.stopPropagation();
    if (isSpeaking && previewingValue === optionValue) {
      setPreviewingValue(null);
      onStopVoice?.();
      return;
    }
    setPreviewingValue(optionValue);
    onPreviewVoice?.(optionValue);
  };

  const handleKeyDown = (event) => {
    if (disabled) return;
    const isTypingInSearch =
      document.activeElement === searchInputRef.current;

    if (!isOpen) {
      if (
        event.key === "ArrowDown" ||
        event.key === "ArrowUp" ||
        event.key === "Enter" ||
        event.key === " "
      ) {
        event.preventDefault();
        openMenu();
      }
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu({ restoreFocus: true });
      return;
    }

    if (event.key === "Tab") {
      closeMenu({ restoreFocus: false });
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (filteredOptions.length === 0) return;
      setHighlightedIndex((prev) =>
        prev + 1 >= filteredOptions.length ? 0 : prev + 1
      );
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (filteredOptions.length === 0) return;
      setHighlightedIndex((prev) =>
        prev - 1 < 0 ? filteredOptions.length - 1 : prev - 1
      );
      return;
    }

    if (!isTypingInSearch && event.key === "Home") {
      event.preventDefault();
      if (filteredOptions.length > 0) setHighlightedIndex(0);
      return;
    }

    if (!isTypingInSearch && event.key === "End") {
      event.preventDefault();
      if (filteredOptions.length > 0) {
        setHighlightedIndex(filteredOptions.length - 1);
      }
      return;
    }

    if (event.key === "Enter" && safeHighlightIndex >= 0) {
      const targetTag = event.target?.tagName?.toLowerCase();
      if (
        targetTag === "button" &&
        event.target !== triggerRef.current
      ) {
        return;
      }
      event.preventDefault();
      const chosen = filteredOptions[safeHighlightIndex];
      if (chosen) {
        handleSelectOption(chosen.value);
      }
    }
  };

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyDown}
      className="relative w-full"
    >
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-labelledby={labelId ? `${labelId} ${id}` : undefined}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        onClick={() => (isOpen ? closeMenu() : openMenu())}
        className={`w-full min-h-[48px] px-3.5 py-2 rounded-xl bg-[var(--bg-input)] text-[var(--text-primary)] border transition-colors flex items-center justify-between gap-3 text-left cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--ring-focus)] focus:border-[var(--ring-focus)] disabled:opacity-50 disabled:cursor-not-allowed ${
          isOpen
            ? "border-[var(--ring-focus)] ring-2 ring-[var(--ring-focus)]"
            : "border-[var(--border-control)] hover:bg-[var(--bg-surface)]"
        }`}
      >
        <div className="min-w-0 flex-1 flex flex-col">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
              {selectedMeta.displayName}
            </span>
            <span
              className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                selectedMeta.unavailable
                  ? "bg-[var(--accent-attention-bg)] text-[var(--accent-attention)] border-[var(--accent-attention)]/50"
                  : "bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]"
              }`}
            >
              {selectedMeta.badge}
            </span>
          </div>
          <span className="text-xs text-[var(--text-secondary)] truncate">
            {selectedMeta.subtitle}
          </span>
        </div>

        <FiChevronDown
          className={`w-4 h-4 text-[var(--text-secondary)] shrink-0 transition-transform duration-150 ${
            isOpen ? "rotate-180 text-[var(--text-primary)]" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-2 z-40 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-control)] shadow-xl overflow-hidden">
          {showToolbar && (
            <div className="p-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col gap-2">
              {formattedVoices.length > 5 && (
                <div className="relative">
                  <FiSearch
                    className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setHighlightedIndex(0);
                    }}
                    placeholder="Search English voices or accents..."
                    aria-label="Search English voices"
                    className="w-full min-h-[38px] pl-9 pr-8 py-1.5 rounded-xl bg-[var(--bg-input)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] border border-[var(--border-control)] focus:outline-none focus:ring-2 focus:ring-[var(--ring-focus)]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      aria-label="Clear voice search"
                      onClick={() => {
                        setSearchQuery("");
                        setHighlightedIndex(0);
                        searchInputRef.current?.focus();
                      }}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] cursor-pointer"
                    >
                      <FiX className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}

              {availableRegions.length > 1 && (
                <div
                  role="group"
                  aria-label="Filter voices by accent"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  <button
                    type="button"
                    aria-pressed={regionFilter === "ALL"}
                    onClick={() => {
                      setRegionFilter("ALL");
                      setHighlightedIndex(0);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      regionFilter === "ALL"
                        ? "bg-[var(--accent-solid)] text-[var(--accent-solid-ink)] border-[var(--accent-solid)]"
                        : "bg-[var(--bg-input)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]"
                    }`}
                  >
                    All ({formattedVoices.length})
                  </button>
                  {availableRegions.map((region) => {
                    const isActive = regionFilter === region.code;
                    return (
                      <button
                        key={region.code}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => {
                          setRegionFilter(region.code);
                          setHighlightedIndex(0);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          isActive
                            ? "bg-[var(--accent-solid)] text-[var(--accent-solid-ink)] border-[var(--accent-solid)]"
                            : "bg-[var(--bg-input)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]"
                        }`}
                      >
                        {region.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <ul
            id={listboxId}
            role="listbox"
            aria-labelledby={labelId}
            className="max-h-72 overflow-y-auto py-1.5 flex flex-col gap-0.5"
          >
            {filteredOptions.length === 0 ? (
              <li className="px-4 py-6 text-center text-sm text-[var(--text-secondary)]">
                No English voices match "{searchQuery}".
              </li>
            ) : (
              filteredOptions.map((option, index) => {
                const isSelected = option.value === value;
                const isHighlighted = index === safeHighlightIndex;
                const isPreviewing = activePreviewValue === option.value;

                return (
                  <li
                    key={
                      option.isDefaultOption
                        ? "__default__"
                        : `${option.value}-${option.lang}`
                    }
                    ref={(el) => {
                      optionRefs.current[index] = el;
                    }}
                    role="presentation"
                    onMouseEnter={() => setHighlightedIndex(index)}
                    className={`mx-1.5 rounded-xl flex items-center gap-1 transition-colors ${
                      isSelected
                        ? "bg-[var(--bg-surface-elevated)]"
                        : isHighlighted
                          ? "bg-[var(--bg-surface)]"
                          : ""
                    }`}
                  >
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelectOption(option.value)}
                      className="flex-1 min-w-0 min-h-[44px] px-3 py-2 flex items-center gap-2.5 text-left cursor-pointer focus:outline-none"
                    >
                      <span
                        className={`w-4 h-4 shrink-0 inline-flex items-center justify-center ${
                          isSelected
                            ? "text-[var(--accent-listening)]"
                            : "text-transparent"
                        }`}
                        aria-hidden="true"
                      >
                        <FiCheck className="w-4 h-4" />
                      </span>

                      <div className="min-w-0 flex-1 flex flex-col">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`text-sm truncate ${
                              isSelected
                                ? "font-semibold text-[var(--text-primary)]"
                                : "font-medium text-[var(--text-primary)]"
                            }`}
                          >
                            {option.displayName}
                          </span>
                          <span
                            className={`shrink-0 px-1.5 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wide border ${
                              option.isUnavailableOption
                                ? "bg-[var(--accent-attention-bg)] text-[var(--accent-attention)] border-[var(--accent-attention)]/40"
                                : option.isDefaultOption
                                  ? "bg-[var(--accent-listening-bg)] text-[var(--accent-listening)] border-[var(--accent-listening)]/40"
                                  : "bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-subtle)]"
                            }`}
                          >
                            {option.isDefaultOption
                              ? "Default"
                              : option.regionLabel}
                          </span>
                        </div>
                        <span className="text-xs text-[var(--text-secondary)] truncate">
                          {option.subtitle}
                        </span>
                      </div>
                    </button>

                    {!option.isUnavailableOption && (
                      <button
                        type="button"
                        aria-label={
                          isPreviewing
                            ? `Stop previewing ${option.displayName}`
                            : `Preview ${option.displayName}`
                        }
                        title={
                          isPreviewing
                            ? `Stop preview`
                            : `Preview ${option.displayName}`
                        }
                        onClick={(event) =>
                          handlePreviewClick(event, option.value)
                        }
                        className={`mr-1.5 w-9 h-9 rounded-lg inline-flex items-center justify-center shrink-0 border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ring-focus)] ${
                          isPreviewing
                            ? "bg-[var(--accent-solid)] text-[var(--accent-solid-ink)] border-[var(--accent-solid)]"
                            : "bg-transparent text-[var(--text-secondary)] border-transparent hover:text-[var(--text-primary)] hover:bg-[var(--bg-canvas)] hover:border-[var(--border-subtle)]"
                        }`}
                      >
                        <FiVolume2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

export default VoiceSelect;
