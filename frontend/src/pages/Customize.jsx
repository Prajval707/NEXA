import React, { useContext, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiLogOut } from "react-icons/fi";
import { UserDataContext } from "../context/userDataContext";
import { normalizePresetKey } from "../constants/presets";
import { logout } from "../api/auth";
import { updateAssistant } from "../api/user";
import { getApiErrorMessage } from "../api/client";
import AppSidebar from "../components/AppSidebar";
import Button from "../components/ui/Button";
import InputField from "../components/ui/InputField";
import AlertBanner from "../components/ui/AlertBanner";
import ThemeToggle from "../components/ui/ThemeToggle";
import AssistantPreviewCard from "../components/customize/AssistantPreviewCard";
import AvatarPicker from "../components/customize/AvatarPicker";
import VoiceSelect from "../components/customize/VoiceSelect";
import nexaLogo from "../assets/nexa-logo.png";
import {
  devLog,
  filterEnglishVoices,
  isSpeechSynthesisSupported,
  normalizeVoiceRate,
  selectSpeechVoice,
  splitSpeechChunks,
  waitForVoices,
} from "../utils/speechVoice";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const VOICES_LOAD_TIMEOUT_MS = 1500;
const PREVIEW_CHUNK_TIMEOUT_MIN_MS = 12000;
const PREVIEW_CHUNK_TIMEOUT_MAX_MS = 45000;

function getInitialAvatarSelection(assistantImage) {
  if (!assistantImage || assistantImage === "input") return "";
  return normalizePresetKey(assistantImage) || assistantImage;
}

const Customize = () => {
  const { userData, setUserData } = useContext(UserDataContext);
  const navigate = useNavigate();

  const isExistingAssistant = Boolean(
    userData?.assistantImage && userData?.assistantName
  );
  const speechSupported = isSpeechSynthesisSupported();

  const initialSelection = getInitialAvatarSelection(userData?.assistantImage);
  const initialCustomUrl =
    initialSelection && !normalizePresetKey(initialSelection)
      ? initialSelection
      : null;

  const [selectedAvatar, setSelectedAvatar] = useState(initialSelection);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [customPreviewUrl, setCustomPreviewUrl] = useState(initialCustomUrl);
  const [assistantName, setAssistantName] = useState(
    userData?.assistantName || ""
  );
  const [voiceName, setVoiceName] = useState(userData?.voiceName || "");
  const [voiceRate, setVoiceRate] = useState(
    userData?.voiceRate ? Number(userData.voiceRate) : 1
  );

  const [voices, setVoices] = useState([]);
  const [voicesLoaded, setVoicesLoaded] = useState(false);
  const [isSpeakingPreview, setIsSpeakingPreview] = useState(false);

  const [uploadError, setUploadError] = useState("");
  const [nameError, setNameError] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const objectUrlRef = useRef(null);
  const utteranceRef = useRef(null);
  const previewIdRef = useRef(0);
  const previewWatchdogRef = useRef(null);
  const previewDelayTimerRef = useRef(null);
  const previewDelayResolveRef = useRef(null);
  const isMountedRef = useRef(true);

  const revokeObjectUrl = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  const clearPreviewTimers = () => {
    if (previewWatchdogRef.current) {
      clearTimeout(previewWatchdogRef.current);
      previewWatchdogRef.current = null;
    }
    if (previewDelayTimerRef.current) {
      clearTimeout(previewDelayTimerRef.current);
      previewDelayTimerRef.current = null;
    }
    if (previewDelayResolveRef.current) {
      const resolve = previewDelayResolveRef.current;
      previewDelayResolveRef.current = null;
      resolve();
    }
  };

  const stopPreviewSpeech = () => {
    previewIdRef.current += 1;
    clearPreviewTimers();
    utteranceRef.current = null;
    if (isMountedRef.current) {
      setIsSpeakingPreview(false);
    }
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
  };

  useEffect(() => {
    if (!speechSupported) return undefined;

    let cancelled = false;
    const synth = window.speechSynthesis;

    const handleVoicesChanged = () => {
      if (cancelled) return;
      const available = synth.getVoices?.() || [];
      if (available.length > 0) {
        setVoices(available);
        setVoicesLoaded(true);
      }
    };

    synth.addEventListener("voiceschanged", handleVoicesChanged);

    waitForVoices(VOICES_LOAD_TIMEOUT_MS).then((available) => {
      if (cancelled) return;
      if (available.length > 0) {
        setVoices(available);
      }
      setVoicesLoaded(true);
    });

    return () => {
      cancelled = true;
      synth.removeEventListener("voiceschanged", handleVoicesChanged);
    };
  }, [speechSupported]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      previewIdRef.current += 1;
      clearPreviewTimers();
      utteranceRef.current = null;
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
      if (isSpeechSynthesisSupported()) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const englishVoices = filterEnglishVoices(voices);
  const savedVoiceSelection = voicesLoaded
    ? selectSpeechVoice({ voices, voiceName, text: "" })
    : null;
  const isSavedVoiceUnavailable = Boolean(
    voiceName && voicesLoaded && savedVoiceSelection?.isMissingSavedVoice
  );

  const previewVoice = async (
    nextVoiceName = voiceName,
    nextRate = voiceRate
  ) => {
    if (!speechSupported || typeof SpeechSynthesisUtterance === "undefined") {
      return;
    }

    const synth = window.speechSynthesis;
    const hadActiveSpeech = Boolean(synth.speaking || synth.pending);

    previewIdRef.current += 1;
    const currentPreviewId = previewIdRef.current;
    clearPreviewTimers();
    utteranceRef.current = null;
    synth.cancel();
    setIsSpeakingPreview(true);

    const availableVoices = await waitForVoices(VOICES_LOAD_TIMEOUT_MS);
    if (!isMountedRef.current || previewIdRef.current !== currentPreviewId) {
      return;
    }

    if (availableVoices.length > 0) {
      setVoices((prev) => (prev.length > 0 ? prev : availableVoices));
      setVoicesLoaded(true);
    }

    if (hadActiveSpeech) {
      await new Promise((resolve) => {
        previewDelayResolveRef.current = resolve;
        previewDelayTimerRef.current = setTimeout(() => {
          previewDelayTimerRef.current = null;
          previewDelayResolveRef.current = null;
          resolve();
        }, 40);
      });
      if (!isMountedRef.current || previewIdRef.current !== currentPreviewId) {
        return;
      }
    }

    const trimmed = assistantName.trim();
    const sampleText = `Hi, I am ${trimmed || "your assistant"}. This is how I sound.`;
    const selection = selectSpeechVoice({
      voices: availableVoices,
      voiceName: nextVoiceName,
      text: sampleText,
    });
    const rate = normalizeVoiceRate(nextRate);
    const chunks = splitSpeechChunks(sampleText);

    if (chunks.length === 0) {
      setIsSpeakingPreview(false);
      return;
    }

    devLog("voice-selected", {
      context: "test-voice",
      source: selection.source,
      voiceName: selection.voice?.name || null,
      lang: selection.lang,
      rate,
      detectedLang: selection.detectedLang,
      isMissingSavedVoice: selection.isMissingSavedVoice,
      chunkCount: chunks.length,
    });

    const speakChunk = (chunkIndex) => {
      if (!isMountedRef.current || previewIdRef.current !== currentPreviewId) {
        return;
      }

      if (chunkIndex >= chunks.length) {
        clearPreviewTimers();
        utteranceRef.current = null;
        setIsSpeakingPreview(false);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(chunks[chunkIndex]);
      utterance.lang = selection.lang;
      if (selection.voice) {
        utterance.voice = selection.voice;
      }
      utterance.rate = rate;

      let chunkSettled = false;
      const isActiveUtterance = () =>
        isMountedRef.current &&
        previewIdRef.current === currentPreviewId &&
        utteranceRef.current === utterance;

      const estimatedMs =
        Math.ceil((chunks[chunkIndex].length / (10 * rate)) * 1000) + 8000;
      const chunkTimeoutMs = Math.min(
        PREVIEW_CHUNK_TIMEOUT_MAX_MS,
        Math.max(PREVIEW_CHUNK_TIMEOUT_MIN_MS, estimatedMs)
      );

      clearPreviewTimers();
      previewWatchdogRef.current = setTimeout(() => {
        if (chunkSettled || !isActiveUtterance()) return;
        chunkSettled = true;
        devLog("speech-watchdog-timeout", {
          context: "test-voice",
          chunkIndex,
          chunkCount: chunks.length,
          timeoutMs: chunkTimeoutMs,
        });
        utteranceRef.current = null;
        synth.cancel();
        setIsSpeakingPreview(false);
      }, chunkTimeoutMs);

      utterance.onstart = () => {
        if (isActiveUtterance()) {
          setIsSpeakingPreview(true);
        }
      };

      utterance.onend = () => {
        if (chunkSettled || !isActiveUtterance()) return;
        chunkSettled = true;
        clearPreviewTimers();
        utteranceRef.current = null;
        speakChunk(chunkIndex + 1);
      };

      utterance.onerror = (event) => {
        if (chunkSettled || !isActiveUtterance()) return;
        chunkSettled = true;
        clearPreviewTimers();
        utteranceRef.current = null;
        devLog("speech-error", {
          context: "test-voice",
          error: event?.error || "unknown",
          chunkIndex,
          chunkCount: chunks.length,
        });
        setIsSpeakingPreview(false);
      };

      utteranceRef.current = utterance;

      try {
        synth.speak(utterance);
      } catch (err) {
        if (chunkSettled || !isActiveUtterance()) return;
        chunkSettled = true;
        clearPreviewTimers();
        utteranceRef.current = null;
        devLog("speech-error", {
          context: "test-voice",
          error: err?.name || "speak-failed",
          chunkIndex,
          chunkCount: chunks.length,
        });
        setIsSpeakingPreview(false);
      }
    };

    speakChunk(0);
  };

  const handleSelectPreset = (presetKey) => {
    revokeObjectUrl();
    setUploadedFile(null);
    setCustomPreviewUrl(null);
    setSelectedAvatar(presetKey);
    setUploadError("");
    setFormError("");
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type || !file.type.startsWith("image/")) {
      setUploadError(
        "Please select a valid image file (PNG, JPG, WebP, or GIF)."
      );
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError(
        "Image must be 5 MB or smaller. Please choose a smaller file."
      );
      return;
    }

    revokeObjectUrl();
    const nextBlobUrl = URL.createObjectURL(file);
    objectUrlRef.current = nextBlobUrl;

    setUploadError("");
    setFormError("");
    setUploadedFile(file);
    setCustomPreviewUrl(nextBlobUrl);
    setSelectedAvatar("upload");
  };

  const handleLogout = async () => {
    stopPreviewSpeech();
    setFormError("");
    try {
      await logout();
      setUserData(null);
      navigate("/signin");
    } catch (error) {
      setFormError(
        getApiErrorMessage(error, "Failed to log out. Please try again.")
      );
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError("");
    setNameError("");

    const trimmedName = assistantName.trim();
    const hasAvatar = Boolean(
      uploadedFile || (selectedAvatar && selectedAvatar !== "upload")
    );

    if (!hasAvatar) {
      setFormError("Please select a preset avatar or upload an image.");
      return;
    }
    if (!trimmedName) {
      setNameError("Please enter an assistant name.");
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("assistantName", trimmedName);
      formData.append("voiceName", voiceName);
      formData.append("voiceRate", String(voiceRate));

      if (uploadedFile) {
        formData.append("assistantImage", uploadedFile);
      } else {
        const normalized =
          normalizePresetKey(selectedAvatar) || selectedAvatar;
        formData.append("imageUrl", normalized);
      }

      const result = await updateAssistant(formData);
      stopPreviewSpeech();
      setUserData(result.data);
      navigate("/");
    } catch (error) {
      setFormError(
        getApiErrorMessage(
          error,
          "Failed to save assistant settings. Please try again."
        )
      );
    } finally {
      setSaving(false);
    }
  };

  const hasPreviewAvatar = Boolean(
    uploadedFile || (selectedAvatar && selectedAvatar !== "upload")
  );
  const previewSrc = uploadedFile
    ? customPreviewUrl
    : selectedAvatar && selectedAvatar !== "upload"
      ? selectedAvatar
      : null;

  return (
    <div className="min-h-dvh w-full bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col">
      {isExistingAssistant ? (
        <AppSidebar
          activeRoute="customize"
          onHome={() => {
            stopPreviewSpeech();
            navigate("/");
          }}
          onCustomize={() => {}}
          onLogout={handleLogout}
        />
      ) : (
        <header className="w-full border-b border-[var(--border-subtle)] bg-[var(--bg-header)] backdrop-blur-md sticky top-0 z-30">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={nexaLogo}
                alt="NEXA logo"
                className="w-9 h-9 rounded-xl object-cover shrink-0 border border-[var(--border-subtle)]"
              />
              <span
                className="font-bold text-base sm:text-lg tracking-tight truncate"
                style={{ fontFamily: "Sora, sans-serif" }}
              >
                NEXA Setup
              </span>
            </div>

            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Button variant="danger" size="sm" onClick={handleLogout}>
                <FiLogOut className="w-4 h-4" aria-hidden="true" />
                <span>Logout</span>
              </Button>
            </div>
          </div>
        </header>
      )}

      <div className={`flex-1 flex flex-col ${isExistingAssistant ? "lg:pl-60 lg:pt-16" : ""}`}>
        <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight">
              {isExistingAssistant
                ? "Customize Your Assistant"
                : "Personalize Your Assistant"}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              Choose an avatar, set a wake-word name, and pick how your assistant
              sounds.
            </p>
          </div>

          <div className="flex flex-col gap-6">
            <div>
            <AssistantPreviewCard
              previewUrl={previewSrc}
              hasAvatar={hasPreviewAvatar}
              assistantName={assistantName}
              voiceName={voiceName}
              voiceRate={voiceRate}
              isSpeaking={isSpeakingPreview}
              speechSupported={speechSupported}
              onTestVoice={() => previewVoice()}
              onStopVoice={stopPreviewSpeech}
            />
          </div>

          <form
            onSubmit={handleSave}
            noValidate
            className="w-full rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 sm:p-6 flex flex-col gap-6 shadow-sm"
          >
            <AvatarPicker
              selectedValue={selectedAvatar}
              customPreviewUrl={customPreviewUrl}
              uploadError={uploadError}
              onSelectPreset={handleSelectPreset}
              onFileSelected={handleFileChange}
            />

            <div
              className="h-px bg-[var(--border-subtle)]"
              aria-hidden="true"
            />

            <InputField
              label="2. Assistant Name (Wake Word)"
              placeholder="e.g. Nexa, Jarvis, Nova Prime"
              value={assistantName}
              onChange={(e) => {
                setAssistantName(e.target.value);
                if (nameError) setNameError("");
              }}
              error={nameError}
              helperText='Say this name as a whole word to trigger voice commands (e.g. "Hey Nexa, what time is it?").'
              required
            />

            <div
              className="h-px bg-[var(--border-subtle)]"
              aria-hidden="true"
            />

            <div className="flex flex-col gap-4">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                3. Voice &amp; Speed
              </p>

              <div className="flex flex-col gap-1.5">
                <label
                  id="voice-select-label"
                  htmlFor="voice-select"
                  className="text-sm font-medium text-[var(--text-primary)]"
                >
                  Voice
                </label>
                <VoiceSelect
                  id="voice-select"
                  labelId="voice-select-label"
                  voices={englishVoices}
                  value={voiceName}
                  fallbackVoice={savedVoiceSelection?.fallbackVoice || null}
                  disabled={!speechSupported}
                  isSpeaking={isSpeakingPreview}
                  onChange={(next) => {
                    setVoiceName(next);
                    previewVoice(next, voiceRate);
                  }}
                  onPreviewVoice={(previewTarget) =>
                    previewVoice(previewTarget, voiceRate)
                  }
                  onStopVoice={stopPreviewSpeech}
                />

                {!speechSupported && (
                  <p className="text-xs text-[var(--text-primary)]">
                    Text-to-speech isn't supported in this browser.
                  </p>
                )}

                {speechSupported && isSavedVoiceUnavailable && (
                  <AlertBanner variant="attention" role="status">
                    Saved voice "{voiceName}" isn't available on this device.{" "}
                    {savedVoiceSelection?.fallbackVoice?.name
                      ? `"${savedVoiceSelection.fallbackVoice.name}" will be used unless you choose another.`
                      : "Your default device voice will be used unless you choose another."}
                  </AlertBanner>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="voice-rate"
                    className="text-sm font-medium text-[var(--text-primary)]"
                  >
                    Speech Speed
                  </label>
                  <span className="text-sm font-semibold text-[var(--text-primary)]">
                    {Number(voiceRate).toFixed(1)}x
                  </span>
                </div>
                <input
                  id="voice-rate"
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.1"
                  value={voiceRate}
                  onChange={(e) => setVoiceRate(Number(e.target.value))}
                  style={{ accentColor: "var(--accent-solid)" }}
                  className="w-full cursor-pointer min-h-[32px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring-focus)]"
                />
                <div className="grid grid-cols-4 gap-2 w-full">
                  {[0.5, 1, 1.5, 2].map((speed) => {
                    const isActive = Math.abs(Number(voiceRate) - speed) < 0.01;
                    return (
                      <button
                        key={speed}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => setVoiceRate(speed)}
                        className={`min-h-[38px] px-2 py-1.5 rounded-xl text-xs font-semibold text-center border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring-focus)] ${
                          isActive
                            ? "bg-[var(--accent-solid)] text-[var(--accent-solid-ink)] border-[var(--accent-solid)]"
                            : "bg-[var(--bg-canvas)] text-[var(--text-primary)] border-[var(--border-control)] hover:bg-[var(--bg-surface-elevated)]"
                        }`}
                      >
                        {speed}x
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {formError && <AlertBanner variant="error">{formError}</AlertBanner>}

            <div className="pt-1 flex flex-col sm:flex-row sm:justify-end gap-3">
              <Button
                type="submit"
                variant="listening"
                size="lg"
                disabled={saving}
                className="w-full sm:w-auto min-w-[220px]"
              >
                {saving
                  ? "Saving..."
                  : isExistingAssistant
                    ? "Save Assistant Settings"
                    : "Create Virtual Assistant"}
              </Button>
            </div>
          </form>
        </div>
      </main>
      </div>
    </div>
  );
};

export default Customize;
