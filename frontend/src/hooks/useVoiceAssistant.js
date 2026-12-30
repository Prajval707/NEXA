import { useCallback, useEffect, useRef, useState } from "react";
import {
  devLog,
  formatMissingVoiceMessage,
  isSpeechSynthesisSupported,
  normalizeVoiceRate,
  selectSpeechVoice,
  splitSpeechChunks,
  waitForVoices,
} from "../utils/speechVoice";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function matchesWakeWord(transcript, assistantName) {
  if (!transcript || !assistantName) return false;
  const normalizedName = assistantName.trim().replace(/\s+/g, " ");
  if (!normalizedName) return false;

  const pattern = normalizedName
    .split(" ")
    .map(escapeRegex)
    .join("\\s+");

  const regex = new RegExp(
    `(?:^|[^\\p{L}\\p{N}_])${pattern}(?=$|[^\\p{L}\\p{N}_])`,
    "iu"
  );
  return regex.test(transcript);
}

const getSpeechRecognitionCtor = () => {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
};

const getUtteranceCtor = () => {
  if (typeof window !== "undefined" && window.SpeechSynthesisUtterance) {
    return window.SpeechSynthesisUtterance;
  }
  if (typeof SpeechSynthesisUtterance !== "undefined") {
    return SpeechSynthesisUtterance;
  }
  return null;
};

const DEFAULT_VOICES_LOAD_TIMEOUT_MS = 1500;
const DEFAULT_THINKING_TIMEOUT_MS = 35000;
const DEFAULT_SPEAKING_CHUNK_TIMEOUT_MIN_MS = 12000;
const DEFAULT_SPEAKING_CHUNK_TIMEOUT_MAX_MS = 45000;
const DEFAULT_RECOGNITION_RESTART_BASE_MS = 300;
const DEFAULT_RECOGNITION_MAX_RESTARTS = 5;
const STABLE_RECOGNITION_SESSION_MS = 5000;

export function useVoiceAssistant({
  assistantName,
  voiceName,
  voiceRate = 1,
  sendCommand,
  onCommandStart,
  onCommandResult,
  voicesLoadTimeoutMs = DEFAULT_VOICES_LOAD_TIMEOUT_MS,
  thinkingTimeoutMs = DEFAULT_THINKING_TIMEOUT_MS,
  speakingChunkTimeoutMinMs = DEFAULT_SPEAKING_CHUNK_TIMEOUT_MIN_MS,
  recognitionRestartBaseMs = DEFAULT_RECOGNITION_RESTART_BASE_MS,
  recognitionMaxRestarts = DEFAULT_RECOGNITION_MAX_RESTARTS,
}) {
  const isSupported = Boolean(getSpeechRecognitionCtor());

  const [voiceState, setVoiceState] = useState("off");
  const [voiceError, setVoiceError] = useState("");
  const [liveTranscript, setLiveTranscript] = useState("");
  const [isListeningEnabled, setIsListeningEnabled] = useState(false);

  const voiceStateRef = useRef("off");
  const shouldListenRef = useRef(false);
  const isPausedRef = useRef(false);
  const isRecognizingRef = useRef(false);
  const isRequestInFlightRef = useRef(false);
  const permissionDeniedRef = useRef(false);
  const isMountedRef = useRef(true);
  const missingVoiceNoticeRef = useRef("");

  const requestIdRef = useRef(0);
  const speechIdRef = useRef(0);
  const activeSessionIdRef = useRef(null);
  const recognitionStateRef = useRef("idle"); // "idle" | "starting" | "active" | "stopping"
  const pendingRestartRef = useRef(false);
  const restartAttemptsRef = useRef(0);
  const recognitionStartedAtRef = useRef(0);

  const restartTimerRef = useRef(null);
  const thinkingWatchdogRef = useRef(null);
  const speakingWatchdogRef = useRef(null);
  const speechDelayTimerRef = useRef(null);
  const speechDelayResolveRef = useRef(null);

  const recognitionRef = useRef(null);
  const utteranceRef = useRef(null);

  const assistantNameRef = useRef(assistantName);
  const voiceNameRef = useRef(voiceName);
  const voiceRateRef = useRef(voiceRate);
  const sendCommandRef = useRef(sendCommand);
  const onCommandStartRef = useRef(onCommandStart);
  const onCommandResultRef = useRef(onCommandResult);

  useEffect(() => {
    assistantNameRef.current = assistantName;
  }, [assistantName]);

  useEffect(() => {
    voiceNameRef.current = voiceName;
  }, [voiceName]);

  useEffect(() => {
    voiceRateRef.current = voiceRate;
  }, [voiceRate]);

  useEffect(() => {
    sendCommandRef.current = sendCommand;
  }, [sendCommand]);

  useEffect(() => {
    onCommandStartRef.current = onCommandStart;
  }, [onCommandStart]);

  useEffect(() => {
    onCommandResultRef.current = onCommandResult;
  }, [onCommandResult]);

  const updateVoiceState = useCallback((next) => {
    const prev = voiceStateRef.current;
    if (prev !== next) {
      devLog("state-change", { from: prev, to: next });
    }
    voiceStateRef.current = next;
    setVoiceState(next);
  }, []);

  const clearRestartTimer = useCallback(() => {
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  }, []);

  const clearThinkingWatchdog = useCallback(() => {
    if (thinkingWatchdogRef.current) {
      clearTimeout(thinkingWatchdogRef.current);
      thinkingWatchdogRef.current = null;
    }
  }, []);

  const clearSpeakingWatchdog = useCallback(() => {
    if (speakingWatchdogRef.current) {
      clearTimeout(speakingWatchdogRef.current);
      speakingWatchdogRef.current = null;
    }
  }, []);

  const clearSpeechDelayTimer = useCallback(() => {
    if (speechDelayTimerRef.current) {
      clearTimeout(speechDelayTimerRef.current);
      speechDelayTimerRef.current = null;
    }
    if (speechDelayResolveRef.current) {
      const resolve = speechDelayResolveRef.current;
      speechDelayResolveRef.current = null;
      resolve();
    }
  }, []);

  const waitSpeechDelay = useCallback((ms) => {
    return new Promise((resolve) => {
      speechDelayResolveRef.current = resolve;
      speechDelayTimerRef.current = setTimeout(() => {
        speechDelayTimerRef.current = null;
        speechDelayResolveRef.current = null;
        resolve();
      }, ms);
    });
  }, []);

  const startRecognitionRef = useRef(null);

  const scheduleRecognitionRestart = useCallback(
    (reason, errorName) => {
      if (
        !isMountedRef.current ||
        !shouldListenRef.current ||
        isPausedRef.current ||
        permissionDeniedRef.current ||
        isRequestInFlightRef.current ||
        voiceStateRef.current === "error" ||
        voiceStateRef.current === "off"
      ) {
        return;
      }

      const nextAttempt = restartAttemptsRef.current + 1;
      restartAttemptsRef.current = nextAttempt;

      if (nextAttempt > recognitionMaxRestarts) {
        devLog("recognition-backoff-exhausted", {
          attempts: nextAttempt - 1,
          reason,
          errorName,
        });
        shouldListenRef.current = false;
        setIsListeningEnabled(false);
        isPausedRef.current = false;
        pendingRestartRef.current = false;
        activeSessionIdRef.current = null;
        setLiveTranscript("");
        setVoiceError(
          "Could not keep microphone listening active. Please try starting again."
        );
        updateVoiceState("error");
        return;
      }

      const delayMs = Math.min(
        recognitionRestartBaseMs * 2 ** (nextAttempt - 1),
        5000
      );
      devLog("recognition-restart-scheduled", {
        attempt: nextAttempt,
        maxAttempts: recognitionMaxRestarts,
        delayMs,
        reason,
        errorName,
      });

      clearRestartTimer();
      restartTimerRef.current = setTimeout(() => {
        restartTimerRef.current = null;
        startRecognitionRef.current?.();
      }, delayMs);
    },
    [
      clearRestartTimer,
      recognitionMaxRestarts,
      recognitionRestartBaseMs,
      updateVoiceState,
    ]
  );

  const stopRecognitionSafely = useCallback(() => {
    clearRestartTimer();
    pendingRestartRef.current = false;
    activeSessionIdRef.current = null;

    const recognition = recognitionRef.current;
    if (
      !recognition ||
      recognitionStateRef.current === "idle" ||
      recognitionStateRef.current === "stopping"
    ) {
      return;
    }

    recognitionStateRef.current = "stopping";
    try {
      recognition.stop();
    } catch (err) {
      if (err?.name === "InvalidStateError") {
        recognitionStateRef.current = "idle";
        isRecognizingRef.current = false;
      } else {
        devLog("recognition-stop-error", { name: err?.name || "Error" });
      }
    }
  }, [clearRestartTimer]);

  const startRecognitionSafely = useCallback(() => {
    clearRestartTimer();
    const recognition = recognitionRef.current;
    if (
      !recognition ||
      !isMountedRef.current ||
      !shouldListenRef.current ||
      isPausedRef.current ||
      permissionDeniedRef.current
    ) {
      return;
    }

    if (
      recognitionStateRef.current === "active" ||
      recognitionStateRef.current === "starting" ||
      isRecognizingRef.current
    ) {
      return;
    }

    if (recognitionStateRef.current === "stopping") {
      pendingRestartRef.current = true;
      return;
    }

    activeSessionIdRef.current = true;
    recognitionStateRef.current = "starting";
    pendingRestartRef.current = false;

    try {
      recognition.start();
    } catch (err) {
      recognitionStateRef.current = "idle";
      isRecognizingRef.current = false;
      activeSessionIdRef.current = null;
      const errName = err?.name || "Error";
      devLog("recognition-start-error", { name: errName });

      if (errName === "NotAllowedError" || errName === "SecurityError") {
        permissionDeniedRef.current = true;
        shouldListenRef.current = false;
        setIsListeningEnabled(false);
        setVoiceError(
          "Microphone permission was denied. Allow mic access or use text input below."
        );
        updateVoiceState("error");
        return;
      }

      scheduleRecognitionRestart("start-failed", errName);
    }
  }, [clearRestartTimer, scheduleRecognitionRestart, updateVoiceState]);

  useEffect(() => {
    startRecognitionRef.current = startRecognitionSafely;
  }, [startRecognitionSafely]);

  const resumeOrResetAfterSpeech = useCallback(() => {
    if (!isMountedRef.current) return;
    isPausedRef.current = false;

    if (shouldListenRef.current && !permissionDeniedRef.current) {
      updateVoiceState("waiting");
      startRecognitionSafely();
    } else if (voiceStateRef.current !== "error") {
      updateVoiceState("off");
    }
  }, [startRecognitionSafely, updateVoiceState]);

  const cancelSpeech = useCallback(() => {
    speechIdRef.current += 1;
    clearSpeakingWatchdog();
    clearSpeechDelayTimer();
    utteranceRef.current = null;
    if (isSpeechSynthesisSupported()) {
      window.speechSynthesis.cancel();
    }
  }, [clearSpeakingWatchdog, clearSpeechDelayTimer]);

  const applyMissingVoiceNotice = useCallback((selection) => {
    if (selection.isMissingSavedVoice) {
      const notice = formatMissingVoiceMessage(
        selection.missingVoiceName,
        selection.fallbackVoice
      );
      missingVoiceNoticeRef.current = notice;
      if (voiceStateRef.current !== "error") {
        setVoiceError(notice);
      }
      return;
    }

    if (missingVoiceNoticeRef.current) {
      missingVoiceNoticeRef.current = "";
      if (voiceStateRef.current !== "error") {
        setVoiceError((prev) => (prev ? "" : prev));
      }
    }
  }, []);

  useEffect(() => {
    if (!isSpeechSynthesisSupported()) {
      missingVoiceNoticeRef.current = "";
      return undefined;
    }

    let cancelled = false;
    const trimmed = typeof voiceName === "string" ? voiceName.trim() : "";

    waitForVoices(voicesLoadTimeoutMs).then((voices) => {
      if (cancelled || !isMountedRef.current) return;
      const selection = selectSpeechVoice({
        voices,
        voiceName: trimmed,
        text: "",
      });
      if (selection.isMissingSavedVoice) {
        devLog("voice-missing", {
          context: "home",
          missingVoiceName: selection.missingVoiceName,
          fallbackVoiceName: selection.fallbackVoice?.name || null,
          lang: selection.lang,
        });
      }
      applyMissingVoiceNotice(selection);
    });

    return () => {
      cancelled = true;
    };
  }, [applyMissingVoiceNotice, voiceName, voicesLoadTimeoutMs]);

  const speak = useCallback(
    async (text) => {
      if (!isMountedRef.current) return;
      const UtteranceCtor = getUtteranceCtor();
      if (
        !text ||
        !text.trim() ||
        !isSpeechSynthesisSupported() ||
        !UtteranceCtor
      ) {
        resumeOrResetAfterSpeech();
        return;
      }

      const synth = window.speechSynthesis;
      const hadActiveSpeech = Boolean(synth.speaking || synth.pending);

      cancelSpeech();
      const currentSpeechId = speechIdRef.current;
      isPausedRef.current = true;
      stopRecognitionSafely();
      updateVoiceState("speaking");

      const voices = await waitForVoices(voicesLoadTimeoutMs);
      if (!isMountedRef.current || speechIdRef.current !== currentSpeechId) {
        return;
      }

      if (hadActiveSpeech) {
        await waitSpeechDelay(40);
        if (!isMountedRef.current || speechIdRef.current !== currentSpeechId) {
          return;
        }
      }

      const selection = selectSpeechVoice({
        voices,
        voiceName: voiceNameRef.current,
        text,
      });
      const rate = normalizeVoiceRate(voiceRateRef.current);

      applyMissingVoiceNotice(selection);

      const chunks = splitSpeechChunks(text);
      if (chunks.length === 0) {
        resumeOrResetAfterSpeech();
        return;
      }

      if (import.meta.env.DEV) {
        console.log("[NEXA] Reply:", text);
      }

      devLog("voice-selected", {
        context: "home",
        source: selection.source,
        voiceName: selection.voice?.name || null,
        lang: selection.lang,
        rate,
        detectedLang: selection.detectedLang,
        isMissingSavedVoice: selection.isMissingSavedVoice,
        chunkCount: chunks.length,
      });

      const speakChunk = (chunkIndex) => {
        if (!isMountedRef.current || speechIdRef.current !== currentSpeechId) {
          return;
        }

        if (chunkIndex >= chunks.length) {
          clearSpeakingWatchdog();
          utteranceRef.current = null;
          resumeOrResetAfterSpeech();
          return;
        }

        const utterance = new UtteranceCtor(chunks[chunkIndex]);
        utterance.lang = selection.lang;
        if (selection.voice) {
          utterance.voice = selection.voice;
        }
        utterance.rate = rate;

        let chunkSettled = false;
        const isActiveUtterance = () =>
          isMountedRef.current &&
          speechIdRef.current === currentSpeechId &&
          utteranceRef.current === utterance;

        const estimatedMs =
          Math.ceil((chunks[chunkIndex].length / (10 * rate)) * 1000) + 8000;
        const chunkTimeoutMs = Math.min(
          DEFAULT_SPEAKING_CHUNK_TIMEOUT_MAX_MS,
          Math.max(speakingChunkTimeoutMinMs, estimatedMs)
        );

        clearSpeakingWatchdog();
        speakingWatchdogRef.current = setTimeout(() => {
          if (chunkSettled || !isActiveUtterance()) {
            return;
          }
          chunkSettled = true;
          devLog("speech-watchdog-timeout", {
            context: "home",
            chunkIndex,
            chunkCount: chunks.length,
            timeoutMs: chunkTimeoutMs,
          });
          cancelSpeech();
          resumeOrResetAfterSpeech();
        }, chunkTimeoutMs);

        utterance.onstart = () => {
          if (!isActiveUtterance()) return;
          updateVoiceState("speaking");
        };

        utterance.onend = () => {
          if (chunkSettled || !isActiveUtterance()) return;
          chunkSettled = true;
          clearSpeakingWatchdog();
          utteranceRef.current = null;
          speakChunk(chunkIndex + 1);
        };

        utterance.onerror = (event) => {
          if (chunkSettled || !isActiveUtterance()) return;
          chunkSettled = true;
          clearSpeakingWatchdog();
          utteranceRef.current = null;
          devLog("speech-error", {
            context: "home",
            error: event?.error || "unknown",
            chunkIndex,
            chunkCount: chunks.length,
          });
          resumeOrResetAfterSpeech();
        };

        utteranceRef.current = utterance;

        try {
          synth.speak(utterance);
        } catch (err) {
          if (chunkSettled || !isActiveUtterance()) return;
          chunkSettled = true;
          clearSpeakingWatchdog();
          utteranceRef.current = null;
          devLog("speech-error", {
            context: "home",
            error: err?.name || "speak-failed",
            chunkIndex,
            chunkCount: chunks.length,
          });
          resumeOrResetAfterSpeech();
        }
      };

      speakChunk(0);
    },
    [
      applyMissingVoiceNotice,
      cancelSpeech,
      clearSpeakingWatchdog,
      resumeOrResetAfterSpeech,
      speakingChunkTimeoutMinMs,
      stopRecognitionSafely,
      updateVoiceState,
      voicesLoadTimeoutMs,
      waitSpeechDelay,
    ]
  );

  const executeCommand = useCallback(
    async (rawCommand) => {
      const commandText = rawCommand?.trim();
      if (!commandText || isRequestInFlightRef.current || !isMountedRef.current) {
        return;
      }

      isRequestInFlightRef.current = true;
      isPausedRef.current = true;
      const currentRequestId = ++requestIdRef.current;

      setLiveTranscript("");
      stopRecognitionSafely();
      updateVoiceState("thinking");
      onCommandStartRef.current?.(commandText);

      clearThinkingWatchdog();
      thinkingWatchdogRef.current = setTimeout(() => {
        if (
          !isMountedRef.current ||
          requestIdRef.current !== currentRequestId ||
          !isRequestInFlightRef.current
        ) {
          return;
        }
        requestIdRef.current += 1;
        isRequestInFlightRef.current = false;
        thinkingWatchdogRef.current = null;
        devLog("thinking-watchdog-timeout", { timeoutMs: thinkingTimeoutMs });
        const fallback = "Sorry, that request took too long. Please try again.";
        onCommandResultRef.current?.(null, commandText, fallback);
        speak(fallback);
      }, thinkingTimeoutMs);

      try {
        const data = await sendCommandRef.current(commandText);
        if (!isMountedRef.current || requestIdRef.current !== currentRequestId) {
          return;
        }

        clearThinkingWatchdog();
        isRequestInFlightRef.current = false;

        if (!data) {
          const fallback = "Sorry, I couldn't reach the server right now.";
          onCommandResultRef.current?.(null, commandText, fallback);
          speak(fallback);
          return;
        }

        onCommandResultRef.current?.(data, commandText, data.response);
        speak(data.response);
      } catch (err) {
        if (!isMountedRef.current || requestIdRef.current !== currentRequestId) {
          return;
        }
        clearThinkingWatchdog();
        isRequestInFlightRef.current = false;
        devLog("command-error", { name: err?.name || "Error" });
        const fallback = "Sorry, something went wrong processing that request.";
        onCommandResultRef.current?.(null, commandText, fallback);
        speak(fallback);
      }
    },
    [
      clearThinkingWatchdog,
      speak,
      stopRecognitionSafely,
      thinkingTimeoutMs,
      updateVoiceState,
    ]
  );

  const attachRecognitionListeners = useCallback(
    (recognition) => {
      const isCurrentRecognition = () =>
        isMountedRef.current &&
        recognitionRef.current === recognition &&
        activeSessionIdRef.current !== null;

      recognition.onstart = () => {
        if (recognitionRef.current !== recognition) return;
        isRecognizingRef.current = true;
        recognitionStateRef.current = "active";
        recognitionStartedAtRef.current = Date.now();

        if (
          !isCurrentRecognition() ||
          !shouldListenRef.current ||
          isPausedRef.current
        ) {
          stopRecognitionSafely();
          return;
        }

        updateVoiceState("waiting");
      };

      recognition.onspeechstart = () => {
        if (
          !isCurrentRecognition() ||
          !shouldListenRef.current ||
          isPausedRef.current ||
          isRequestInFlightRef.current
        ) {
          return;
        }
        restartAttemptsRef.current = 0;
        updateVoiceState("hearing");
      };

      recognition.onspeechend = () => {
        if (
          !isCurrentRecognition() ||
          !shouldListenRef.current ||
          isPausedRef.current
        ) {
          return;
        }
        if (voiceStateRef.current === "hearing") {
          updateVoiceState("waiting");
        }
      };

      recognition.onresult = (event) => {
        if (
          !isCurrentRecognition() ||
          !shouldListenRef.current ||
          isPausedRef.current ||
          isRequestInFlightRef.current
        ) {
          return;
        }

        const lastResult = event.results[event.results.length - 1];
        const transcript = lastResult?.[0]?.transcript?.trim() || "";
        if (!transcript) return;

        restartAttemptsRef.current = 0;

        if (!lastResult.isFinal) {
          updateVoiceState("hearing");
          setLiveTranscript(transcript);
          return;
        }

        if (import.meta.env.DEV) {
          console.log("[NEXA] Heard:", transcript);
        }

        setLiveTranscript("");
        if (matchesWakeWord(transcript, assistantNameRef.current)) {
          executeCommand(transcript);
        } else if (shouldListenRef.current && !isPausedRef.current) {
          updateVoiceState("waiting");
        }
      };

      recognition.onerror = (event) => {
        if (!isMountedRef.current || recognitionRef.current !== recognition) {
          return;
        }
        const code = event?.error || "unknown";
        const hasActiveSession = activeSessionIdRef.current !== null;

        devLog("recognition-error", {
          error: code,
          activeSession: hasActiveSession,
        });

        if (!hasActiveSession) {
          return;
        }

        if (code === "no-speech" || code === "aborted") {
          return;
        }

        activeSessionIdRef.current = null;
        pendingRestartRef.current = false;
        shouldListenRef.current = false;
        setIsListeningEnabled(false);
        isPausedRef.current = false;
        setLiveTranscript("");

        if (code === "not-allowed" || code === "service-not-allowed") {
          permissionDeniedRef.current = true;
          setVoiceError(
            "Microphone permission was denied. Allow mic access or use text input below."
          );
          updateVoiceState("error");
          return;
        }

        if (code === "audio-capture") {
          setVoiceError(
            "No microphone was found. Connect a mic or use text input below."
          );
          updateVoiceState("error");
          return;
        }

        setVoiceError("Voice recognition hit a network or browser error.");
        updateVoiceState("error");
      };

      recognition.onend = () => {
        if (recognitionRef.current !== recognition) return;
        const wasActiveSession = activeSessionIdRef.current !== null;
        isRecognizingRef.current = false;
        recognitionStateRef.current = "idle";
        activeSessionIdRef.current = null;

        if (!isMountedRef.current) return;

        const canListenNow =
          shouldListenRef.current &&
          !isPausedRef.current &&
          !permissionDeniedRef.current &&
          !isRequestInFlightRef.current &&
          voiceStateRef.current !== "error" &&
          voiceStateRef.current !== "off";

        if (pendingRestartRef.current) {
          pendingRestartRef.current = false;
          if (canListenNow) {
            startRecognitionSafely();
          }
          return;
        }

        if (!wasActiveSession || !canListenNow) {
          return;
        }

        if (
          recognitionStartedAtRef.current > 0 &&
          Date.now() - recognitionStartedAtRef.current >=
            STABLE_RECOGNITION_SESSION_MS
        ) {
          restartAttemptsRef.current = 0;
        }

        scheduleRecognitionRestart("unexpected-end");
      };
    },
    [
      executeCommand,
      scheduleRecognitionRestart,
      startRecognitionSafely,
      stopRecognitionSafely,
      updateVoiceState,
    ]
  );

  const detachRecognition = useCallback((recognition) => {
    if (!recognition) return;
    recognition.onstart = null;
    recognition.onspeechstart = null;
    recognition.onspeechend = null;
    recognition.onresult = null;
    recognition.onerror = null;
    recognition.onend = null;
    try {
      recognition.abort();
    } catch (err) {
      if (err?.name !== "InvalidStateError") {
        devLog("recognition-abort-error", { name: err?.name || "Error" });
      }
    }
  }, []);

  const ensureRecognition = useCallback(() => {
    if (recognitionRef.current) {
      return recognitionRef.current;
    }
    const SpeechRecognition = getSpeechRecognitionCtor();
    if (!SpeechRecognition) return null;

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognitionRef.current = recognition;
    attachRecognitionListeners(recognition);
    return recognition;
  }, [attachRecognitionListeners]);

  useEffect(() => {
    isMountedRef.current = true;
    const recognition = ensureRecognition();
    if (!recognition) {
      return () => {
        isMountedRef.current = false;
        requestIdRef.current += 1;
        clearThinkingWatchdog();
        cancelSpeech();
      };
    }

    return () => {
      isMountedRef.current = false;
      shouldListenRef.current = false;
      isPausedRef.current = false;
      isRequestInFlightRef.current = false;
      pendingRestartRef.current = false;
      activeSessionIdRef.current = null;
      requestIdRef.current += 1;
      clearRestartTimer();
      clearThinkingWatchdog();
      cancelSpeech();

      const current = recognitionRef.current;
      recognitionRef.current = null;
      detachRecognition(current);
      isRecognizingRef.current = false;
      recognitionStateRef.current = "idle";
    };
  }, [
    cancelSpeech,
    clearRestartTimer,
    clearThinkingWatchdog,
    detachRecognition,
    ensureRecognition,
  ]);

  const startListening = useCallback(() => {
    if (!isSupported) {
      setVoiceError(
        "Voice recognition is not supported in this browser. Use text input below."
      );
      updateVoiceState("error");
      return;
    }

    permissionDeniedRef.current = false;
    restartAttemptsRef.current = 0;
    pendingRestartRef.current = false;
    setVoiceError(missingVoiceNoticeRef.current || "");
    setLiveTranscript("");
    shouldListenRef.current = true;
    setIsListeningEnabled(true);

    if (!isRequestInFlightRef.current && voiceStateRef.current !== "speaking") {
      isPausedRef.current = false;
      ensureRecognition();
      updateVoiceState("waiting");
      startRecognitionSafely();
    }
  }, [ensureRecognition, isSupported, startRecognitionSafely, updateVoiceState]);

  const stopListening = useCallback(() => {
    shouldListenRef.current = false;
    setIsListeningEnabled(false);
    pendingRestartRef.current = false;
    restartAttemptsRef.current = 0;
    setLiveTranscript("");
    clearRestartTimer();
    stopRecognitionSafely();

    if (voiceStateRef.current === "waiting" || voiceStateRef.current === "hearing") {
      updateVoiceState("off");
    }
  }, [clearRestartTimer, stopRecognitionSafely, updateVoiceState]);

  const stopSpeaking = useCallback(() => {
    cancelSpeech();
    resumeOrResetAfterSpeech();
  }, [cancelSpeech, resumeOrResetAfterSpeech]);

  const submitTextCommand = useCallback(
    async (text) => {
      if (isRequestInFlightRef.current) return false;
      await executeCommand(text);
      return true;
    },
    [executeCommand]
  );

  const shutdown = useCallback(() => {
    shouldListenRef.current = false;
    setIsListeningEnabled(false);
    isPausedRef.current = false;
    isRequestInFlightRef.current = false;
    pendingRestartRef.current = false;
    activeSessionIdRef.current = null;
    requestIdRef.current += 1;
    restartAttemptsRef.current = 0;
    setLiveTranscript("");
    clearRestartTimer();
    clearThinkingWatchdog();
    cancelSpeech();
    const current = recognitionRef.current;
    if (current) {
      recognitionRef.current = null;
      detachRecognition(current);
    }
    isRecognizingRef.current = false;
    recognitionStateRef.current = "idle";
    updateVoiceState("off");
  }, [
    cancelSpeech,
    clearRestartTimer,
    clearThinkingWatchdog,
    detachRecognition,
    updateVoiceState,
  ]);

  return {
    isSupported,
    voiceState,
    voiceError,
    liveTranscript,
    isProcessing: voiceState === "thinking",
    isListeningActive: isListeningEnabled,
    startListening,
    stopListening,
    stopSpeaking,
    submitTextCommand,
    shutdown,
  };
}
