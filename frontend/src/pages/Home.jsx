import React, { useCallback, useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserDataContext } from "../context/userDataContext";
import { useVoiceAssistant } from "../hooks/useVoiceAssistant";
import { logout } from "../api/auth";
import { clearAllHistory, deleteHistoryItem } from "../api/user";
import { getApiErrorMessage } from "../api/client";
import AppHeader from "../components/AppHeader";
import AlertBanner from "../components/ui/AlertBanner";
import VoiceAvatar from "../components/home/VoiceAvatar";
import TranscriptPanel from "../components/home/TranscriptPanel";
import OnboardingHints from "../components/home/OnboardingHints";
import VoiceControls from "../components/home/VoiceControls";
import HistoryPanel from "../components/home/HistoryPanel";

function getActionLink(data) {
  if (!data) return null;
  const query = encodeURIComponent(data.userInput || "");

  switch (data.type) {
    case "google-search":
      return {
        label: data.userInput
          ? `Google Search: "${data.userInput}"`
          : "Google Search",
        url: `https://www.google.com/search?q=${query}`,
      };
    case "youtube-search":
    case "youtube-play":
      return {
        label: data.userInput ? `YouTube: "${data.userInput}"` : "YouTube",
        url: `https://www.youtube.com/results?search_query=${query}`,
      };
    case "calculator-open":
      return {
        label: "Google Calculator",
        url: "https://www.google.com/search?q=calculator",
      };
    case "instagram-open":
      return {
        label: "Instagram",
        url: "https://www.instagram.com/",
      };
    case "facebook-open":
      return {
        label: "Facebook",
        url: "https://www.facebook.com/",
      };
    default:
      return null;
  }
}

const Home = () => {
  const {
    userData,
    setUserData,
    getGeminiResponse,
    appendHistoryItem,
    setHistoryItems,
  } = useContext(UserDataContext);
  const navigate = useNavigate();

  const [textInput, setTextInput] = useState("");
  const [userText, setUserText] = useState("");
  const [aiText, setAiText] = useState("");
  const [actionLink, setActionLink] = useState(null);
  const [actionError, setActionError] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  const history = userData?.history || [];

  const handleCommandStart = useCallback((commandText) => {
    setHasInteracted(true);
    setUserText(commandText);
    setAiText("");
    setActionLink(null);
    setActionError("");
  }, []);

  const handleCommandResult = useCallback(
    (data, commandText, spokenText) => {
      setAiText(spokenText || "");
      if (!data) return;

      appendHistoryItem(
        data.historyItem || { command: commandText, response: data.response }
      );

      const link = getActionLink(data);
      if (link) {
        setActionLink(link);
        try {
          window.open(link.url, "_blank", "noopener,noreferrer");
        } catch (err) {
          console.warn("Popup open failed:", err);
        }
      }
    },
    [appendHistoryItem]
  );

  const {
    isSupported,
    voiceState,
    voiceError,
    liveTranscript,
    isProcessing,
    isListeningActive,
    startListening,
    stopListening,
    stopSpeaking,
    submitTextCommand,
    shutdown,
  } = useVoiceAssistant({
    assistantName: userData?.assistantName,
    voiceName: userData?.voiceName,
    voiceRate: userData?.voiceRate,
    sendCommand: getGeminiResponse,
    onCommandStart: handleCommandStart,
    onCommandResult: handleCommandResult,
  });

  const handleLogout = async () => {
    shutdown();
    setActionError("");
    try {
      await logout();
      setUserData(null);
      navigate("/signin");
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, "Failed to log out. Please try again.")
      );
    }
  };

  const handleCustomize = () => {
    shutdown();
    navigate("/customize");
  };

  const handleDeleteHistoryItem = async (id, idx) => {
    setActionError("");
    try {
      if (id) {
        const res = await deleteHistoryItem(id);
        setHistoryItems(res.data);
      } else {
        setHistoryItems(history.filter((_, i) => i !== idx));
      }
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, "Failed to delete history item.")
      );
    }
  };

  const handleClearAllHistory = async () => {
    setActionError("");
    try {
      await clearAllHistory();
      setHistoryItems([]);
    } catch (error) {
      setActionError(getApiErrorMessage(error, "Failed to clear history."));
    }
  };

  const handleTextSubmit = async (e) => {
    e.preventDefault();
    if (isProcessing) return;
    const trimmed = textInput.trim();
    if (!trimmed) return;
    setTextInput("");
    await submitTextCommand(trimmed);
  };

  const showHints =
    !hasInteracted && history.length === 0 && !userText && !aiText;

  return (
    <div className="min-h-dvh w-full bg-[#171A3A] text-[#F4F5FF] flex flex-col">
      <AppHeader
        assistantName={userData?.assistantName}
        historyCount={history.length}
        showHistory={showHistory}
        onToggleHistory={() => setShowHistory((prev) => !prev)}
        onCustomize={handleCustomize}
        onLogout={handleLogout}
      />

      <div className="flex-1 flex flex-col lg:flex-row lg:h-[calc(100dvh-4rem)] lg:overflow-hidden">
        <main className="flex-1 overflow-y-auto px-4 sm:px-6 pt-6 pb-48 lg:py-8 flex flex-col items-center justify-between gap-6">
          <div className="w-full max-w-2xl flex-1 flex flex-col items-center justify-center gap-6">
            <VoiceAvatar
              assistantImage={userData?.assistantImage}
              assistantName={userData?.assistantName}
              voiceState={voiceState}
              voiceError={voiceError}
              isSupported={isSupported}
            />

            {voiceError && (
              <div className="w-full max-w-2xl">
                <AlertBanner variant="attention">{voiceError}</AlertBanner>
              </div>
            )}

            {actionError && (
              <div className="w-full max-w-2xl">
                <AlertBanner variant="error">{actionError}</AlertBanner>
              </div>
            )}

            <TranscriptPanel
              assistantName={userData?.assistantName}
              voiceState={voiceState}
              liveTranscript={liveTranscript}
              userText={userText}
              aiText={aiText}
              actionLink={actionLink}
            />

            {showHints && (
              <OnboardingHints
                assistantName={userData?.assistantName}
                isSupported={isSupported}
                isProcessing={isProcessing}
                onSelectExample={submitTextCommand}
              />
            )}
          </div>

          <VoiceControls
            assistantName={userData?.assistantName}
            isSupported={isSupported}
            voiceState={voiceState}
            isProcessing={isProcessing}
            isListeningActive={isListeningActive}
            textInput={textInput}
            onTextChange={setTextInput}
            onSubmitText={handleTextSubmit}
            onStartListening={startListening}
            onStopListening={stopListening}
            onStopSpeaking={stopSpeaking}
          />
        </main>

        <HistoryPanel
          isOpen={showHistory}
          onClose={() => setShowHistory(false)}
          history={history}
          assistantName={userData?.assistantName}
          actionError={actionError}
          onDeleteItem={handleDeleteHistoryItem}
          onClearAll={handleClearAllHistory}
        />
      </div>
    </div>
  );
};

export default Home;
