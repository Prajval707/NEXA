import { useCallback, useEffect, useRef, useState } from "react";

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

export function useVoiceAssistant({
  assistantName,
  voiceName,
  voiceRate = 1,
  sendCommand,
  onCommandStart,
  onCommandResult,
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

  const requestIdRef = useRef(0);
  const speechIdRef = useRef(0);
  const restartTimerRef = useRef(null);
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
    voiceStateRef.current = next;
    setVoiceState(next);
  }, []);

  const clearRestartTimer = useCallback(() => {
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  }, []);

  const stopRecognitionSafely = useCallback(() => {
    clearRestartTimer();
    const recognition = recognitionRef.current;
    if (!recognition) return;
    try {
      recognition.stop();
    } catch (err) {
      if (err?.name !== "InvalidStateError") {
        console.warn("SpeechRecognition stop warning:", err);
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
      permissionDeniedRef.current ||
      isRecognizingRef.current
    ) {
      return;
    }

    try {
      recognition.start();
    } catch (err) {
      if (err?.name === "InvalidStateError") {
        return;
      }
      shouldListenRef.current = false;
      setIsListeningEnabled(false);
      setVoiceError("Could not start microphone listening.");
      updateVoiceState("error");
    }
  }, [clearRestartTimer, updateVoiceState]);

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
    utteranceRef.current = null;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const speak = useCallback(
    (text) => {
      if (!isMountedRef.current) return;
      if (
        !text ||
        typeof window === "undefined" ||
        !("speechSynthesis" in window)
      ) {
        resumeOrResetAfterSpeech();
        return;
      }

      cancelSpeech();
      const currentSpeechId = speechIdRef.current;
      isPausedRef.current = true;
      stopRecognitionSafely();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";

      if (voiceNameRef.current) {
        const voices = window.speechSynthesis.getVoices();
        const matched = voices.find((v) => v.name === voiceNameRef.current);
        if (matched) utterance.voice = matched;
      }
      if (voiceRateRef.current) {
        utterance.rate = Number(voiceRateRef.current) || 1;
      }

      let settled = false;
      const finishSpeech = () => {
        if (settled) return;
        settled = true;
        utteranceRef.current = null;
        if (!isMountedRef.current || speechIdRef.current !== currentSpeechId) {
          return;
        }
        resumeOrResetAfterSpeech();
      };

      utterance.onstart = () => {
        if (!isMountedRef.current || speechIdRef.current !== currentSpeechId) {
          return;
        }
        updateVoiceState("speaking");
      };

      utterance.onend = finishSpeech;
      utterance.onerror = finishSpeech;

      utteranceRef.current = utterance;
      updateVoiceState("speaking");

      try {
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.warn("SpeechSynthesis speak warning:", err);
        finishSpeech();
      }
    },
    [cancelSpeech, resumeOrResetAfterSpeech, stopRecognitionSafely, updateVoiceState]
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

      try {
        const data = await sendCommandRef.current(commandText);
        if (!isMountedRef.current || requestIdRef.current !== currentRequestId) {
          return;
        }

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
        console.warn("Voice command execution failed:", err);
        if (!isMountedRef.current || requestIdRef.current !== currentRequestId) {
          return;
        }
        isRequestInFlightRef.current = false;
        const fallback = "Sorry, something went wrong processing that request.";
        onCommandResultRef.current?.(null, commandText, fallback);
        speak(fallback);
      }
    },
    [speak, stopRecognitionSafely, updateVoiceState]
  );

  useEffect(() => {
    isMountedRef.current = true;
    const SpeechRecognition = getSpeechRecognitionCtor();
    if (!SpeechRecognition) {
      return () => {
        isMountedRef.current = false;
        requestIdRef.current += 1;
        cancelSpeech();
      };
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognitionRef.current = recognition;

    recognition.onstart = () => {
      isRecognizingRef.current = true;
      if (!isMountedRef.current) return;
      if (shouldListenRef.current && !isPausedRef.current) {
        updateVoiceState("waiting");
      }
    };

    recognition.onspeechstart = () => {
      if (!isMountedRef.current) return;
      if (shouldListenRef.current && !isPausedRef.current) {
        updateVoiceState("hearing");
      }
    };

    recognition.onspeechend = () => {
      if (!isMountedRef.current) return;
      if (
        shouldListenRef.current &&
        !isPausedRef.current &&
        voiceStateRef.current === "hearing"
      ) {
        updateVoiceState("waiting");
      }
    };

    recognition.onresult = (event) => {
      if (
        !isMountedRef.current ||
        !shouldListenRef.current ||
        isPausedRef.current ||
        isRequestInFlightRef.current
      ) {
        return;
      }

      const lastResult = event.results[event.results.length - 1];
      const transcript = lastResult?.[0]?.transcript?.trim() || "";
      if (!transcript) return;

      if (!lastResult.isFinal) {
        updateVoiceState("hearing");
        setLiveTranscript(transcript);
        return;
      }

      setLiveTranscript("");
      if (matchesWakeWord(transcript, assistantNameRef.current)) {
        executeCommand(transcript);
      } else if (shouldListenRef.current && !isPausedRef.current) {
        updateVoiceState("waiting");
      }
    };

    recognition.onerror = (event) => {
      if (!isMountedRef.current) return;
      const code = event?.error;

      if (code === "no-speech") {
        return;
      }
      if (code === "aborted") {
        return;
      }

      if (code === "not-allowed" || code === "service-not-allowed") {
        permissionDeniedRef.current = true;
        shouldListenRef.current = false;
        setIsListeningEnabled(false);
        isPausedRef.current = false;
        setLiveTranscript("");
        setVoiceError(
          "Microphone permission was denied. Allow mic access or use text input below."
        );
        updateVoiceState("error");
        return;
      }

      if (code === "audio-capture") {
        shouldListenRef.current = false;
        setIsListeningEnabled(false);
        isPausedRef.current = false;
        setLiveTranscript("");
        setVoiceError(
          "No microphone was found. Connect a mic or use text input below."
        );
        updateVoiceState("error");
        return;
      }

      shouldListenRef.current = false;
      setIsListeningEnabled(false);
      isPausedRef.current = false;
      setLiveTranscript("");
      setVoiceError("Voice recognition hit a network or browser error.");
      updateVoiceState("error");
    };

    recognition.onend = () => {
      isRecognizingRef.current = false;
      if (!isMountedRef.current) return;

      if (
        shouldListenRef.current &&
        !isPausedRef.current &&
        !permissionDeniedRef.current &&
        !isRequestInFlightRef.current &&
        voiceStateRef.current !== "error" &&
        voiceStateRef.current !== "off"
      ) {
        clearRestartTimer();
        restartTimerRef.current = setTimeout(() => {
          restartTimerRef.current = null;
          startRecognitionSafely();
        }, 150);
      }
    };

    return () => {
      isMountedRef.current = false;
      shouldListenRef.current = false;
      isPausedRef.current = false;
      isRequestInFlightRef.current = false;
      requestIdRef.current += 1;
      clearRestartTimer();
      cancelSpeech();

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
          console.warn("SpeechRecognition abort warning:", err);
        }
      }
      recognitionRef.current = null;
    };
  }, [
    cancelSpeech,
    clearRestartTimer,
    executeCommand,
    startRecognitionSafely,
    updateVoiceState,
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
    setVoiceError("");
    setLiveTranscript("");
    shouldListenRef.current = true;
    setIsListeningEnabled(true);

    if (!isRequestInFlightRef.current && voiceStateRef.current !== "speaking") {
      isPausedRef.current = false;
      updateVoiceState("waiting");
      startRecognitionSafely();
    }
  }, [isSupported, startRecognitionSafely, updateVoiceState]);

  const stopListening = useCallback(() => {
    shouldListenRef.current = false;
    setIsListeningEnabled(false);
    setLiveTranscript("");
    clearRestartTimer();

    if (voiceStateRef.current === "waiting" || voiceStateRef.current === "hearing") {
      stopRecognitionSafely();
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
    requestIdRef.current += 1;
    setLiveTranscript("");
    clearRestartTimer();
    cancelSpeech();
    try {
      recognitionRef.current?.abort();
    } catch (err) {
      if (err?.name !== "InvalidStateError") {
        console.warn("SpeechRecognition shutdown abort warning:", err);
      }
    }
    updateVoiceState("off");
  }, [cancelSpeech, clearRestartTimer, updateVoiceState]);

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
