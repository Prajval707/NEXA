import React, { useContext, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiArrowLeft, FiLogOut } from "react-icons/fi";
import { UserDataContext } from "../context/userDataContext";
import { normalizePresetKey } from "../constants/presets";
import { logout } from "../api/auth";
import { updateAssistant } from "../api/user";
import { getApiErrorMessage } from "../api/client";
import Button from "../components/ui/Button";
import InputField from "../components/ui/InputField";
import AlertBanner from "../components/ui/AlertBanner";
import AssistantPreviewCard from "../components/customize/AssistantPreviewCard";
import AvatarPicker from "../components/customize/AvatarPicker";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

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
  const speechSupported =
    typeof window !== "undefined" && "speechSynthesis" in window;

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

  const revokeObjectUrl = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  const stopPreviewSpeech = () => {
    utteranceRef.current = null;
    setIsSpeakingPreview(false);
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
  };

  useEffect(() => {
    if (!speechSupported) return undefined;

    const loadVoices = (fromEvent = false) => {
      const available = window.speechSynthesis.getVoices();
      if (available.length > 0) {
        setVoices(available);
        setVoicesLoaded(true);
      } else if (fromEvent) {
        setVoicesLoaded(true);
      }
    };

    loadVoices(false);
    const handleVoicesChanged = () => loadVoices(true);
    window.speechSynthesis.addEventListener(
      "voiceschanged",
      handleVoicesChanged
    );

    return () => {
      window.speechSynthesis.removeEventListener(
        "voiceschanged",
        handleVoicesChanged
      );
    };
  }, [speechSupported]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const isSavedVoiceUnavailable = Boolean(
    voiceName &&
      voicesLoaded &&
      !voices.some((voice) => voice.name === voiceName)
  );

  const previewVoice = (
    nextVoiceName = voiceName,
    nextRate = voiceRate
  ) => {
    if (!speechSupported) return;
    window.speechSynthesis.cancel();

    const trimmed = assistantName.trim();
    const utterance = new SpeechSynthesisUtterance(
      `Hi, I am ${trimmed || "your assistant"}. This is how I sound.`
    );

    if (nextVoiceName) {
      const matched = voices.find((voice) => voice.name === nextVoiceName);
      if (matched) utterance.voice = matched;
    }
    utterance.rate = Number(nextRate) || 1;

    utterance.onstart = () => {
      if (utteranceRef.current === utterance) {
        setIsSpeakingPreview(true);
      }
    };
    const finish = () => {
      if (utteranceRef.current === utterance) {
        utteranceRef.current = null;
        setIsSpeakingPreview(false);
      }
    };
    utterance.onend = finish;
    utterance.onerror = finish;

    utteranceRef.current = utterance;
    setIsSpeakingPreview(true);
    window.speechSynthesis.speak(utterance);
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
    <div className="min-h-dvh w-full bg-[#171A3A] text-[#F4F5FF] flex flex-col">
      <header className="w-full border-b border-[rgba(244,245,255,0.14)] bg-[#232750]/85 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {isExistingAssistant ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  stopPreviewSpeech();
                  navigate("/");
                }}
              >
                <FiArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Back to Home</span>
              </Button>
            ) : (
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  aria-hidden="true"
                  className="w-9 h-9 rounded-xl bg-[#4F46E5] border border-[#4FD1C5]/60 flex items-center justify-center font-bold text-[#F4F5FF] text-sm shrink-0"
                  style={{ fontFamily: "Sora, sans-serif" }}
                >
                  N
                </div>
                <span
                  className="font-bold text-base sm:text-lg tracking-tight truncate"
                  style={{ fontFamily: "Sora, sans-serif" }}
                >
                  NEXA Setup
                </span>
              </div>
            )}
          </div>

          <Button variant="secondary" size="sm" onClick={handleLogout}>
            <FiLogOut className="w-4 h-4" aria-hidden="true" />
            <span>Logout</span>
          </Button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F5FF] tracking-tight">
            {isExistingAssistant
              ? "Customize Your Assistant"
              : "Personalize Your Assistant"}
          </h1>
          <p className="text-sm text-[#B8BDE0] mt-1">
            Choose an avatar, set a wake-word name, and pick how your assistant
            sounds.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6 items-start">
          <div className="lg:sticky lg:top-6">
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
            className="w-full rounded-2xl bg-[#232750] border border-[rgba(244,245,255,0.14)] p-5 sm:p-6 flex flex-col gap-6 shadow-xl"
          >
            <AvatarPicker
              selectedValue={selectedAvatar}
              customPreviewUrl={customPreviewUrl}
              uploadError={uploadError}
              onSelectPreset={handleSelectPreset}
              onFileSelected={handleFileChange}
            />

            <div
              className="h-px bg-[rgba(244,245,255,0.14)]"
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
              className="h-px bg-[rgba(244,245,255,0.14)]"
              aria-hidden="true"
            />

            <div className="flex flex-col gap-4">
              <p className="text-sm font-semibold text-[#F4F5FF]">
                3. Voice &amp; Speed
              </p>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="voice-select"
                  className="text-sm font-medium text-[#F4F5FF]"
                >
                  Voice
                </label>
                <select
                  id="voice-select"
                  value={voiceName}
                  disabled={!speechSupported}
                  onChange={(e) => {
                    const next = e.target.value;
                    setVoiceName(next);
                    previewVoice(next, voiceRate);
                  }}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#171A3A] text-[#F4F5FF] border border-[rgba(244,245,255,0.40)] focus:outline-none focus:ring-2 focus:ring-[#4FD1C5] focus:border-[#4FD1C5] disabled:opacity-50"
                >
                  <option value="">Default Device Voice</option>
                  {voiceName &&
                    !voices.some((voice) => voice.name === voiceName) && (
                      <option value={voiceName}>
                        {voiceName} (Unavailable on this device)
                      </option>
                    )}
                  {voices.map((voice) => (
                    <option key={`${voice.name}-${voice.lang}`} value={voice.name}>
                      {voice.name} ({voice.lang})
                    </option>
                  ))}
                </select>

                {!speechSupported && (
                  <p className="text-xs text-[#FFB454]">
                    Text-to-speech isn't supported in this browser.
                  </p>
                )}

                {speechSupported && isSavedVoiceUnavailable && (
                  <AlertBanner variant="attention" role="status">
                    Saved voice "{voiceName}" isn't available on this device.
                    Your default device voice will be used unless you choose
                    another.
                  </AlertBanner>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="voice-rate"
                    className="text-sm font-medium text-[#F4F5FF]"
                  >
                    Speech Speed
                  </label>
                  <span className="text-sm font-semibold text-[#4FD1C5]">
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
                  className="w-full accent-[#4FD1C5] cursor-pointer min-h-[32px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4FD1C5]"
                />
                <div className="flex justify-between text-xs text-[#B8BDE0]">
                  <span>0.5x Slower</span>
                  <span>1.0x Normal</span>
                  <span>2.0x Faster</span>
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
  );
};

export default Customize;
