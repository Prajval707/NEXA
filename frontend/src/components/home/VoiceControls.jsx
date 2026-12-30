import React from "react";
import { FiMic, FiMicOff, FiSend, FiSquare } from "react-icons/fi";
import Button from "../ui/Button";

const VoiceControls = ({
  assistantName,
  isSupported,
  voiceState,
  isProcessing,
  isListeningActive,
  textInput,
  onTextChange,
  onSubmitText,
  onStartListening,
  onStopListening,
  onStopSpeaking,
}) => {
  return (
    <div className="fixed bottom-0 inset-x-0 z-30 bg-[var(--bg-composer)] backdrop-blur-md border-t border-[var(--border-subtle)] px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:static lg:bg-transparent lg:backdrop-blur-none lg:border-t-0 lg:px-0 lg:pt-2 lg:pb-0">
      <div className="w-full max-w-2xl mx-auto flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <Button
            variant={isListeningActive ? "attention" : "listening"}
            size="md"
            disabled={!isSupported}
            onClick={isListeningActive ? onStopListening : onStartListening}
            className="flex-1 sm:flex-none min-w-[170px]"
          >
            {isListeningActive ? (
              <>
                <FiMicOff className="w-4 h-4" aria-hidden="true" />
                <span>Stop Listening</span>
              </>
            ) : (
              <>
                <FiMic className="w-4 h-4" aria-hidden="true" />
                <span>Start Listening</span>
              </>
            )}
          </Button>

          {voiceState === "speaking" && (
            <Button
              variant="danger"
              size="md"
              onClick={onStopSpeaking}
              className="min-w-[140px]"
            >
              <FiSquare className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Stop Speaking</span>
            </Button>
          )}
        </div>

        <form onSubmit={onSubmitText} className="flex items-center gap-2 w-full">
          <label htmlFor="command-input" className="sr-only">
            Type a command for {assistantName || "assistant"}
          </label>
          <input
            id="command-input"
            type="text"
            value={textInput}
            onChange={(e) => onTextChange(e.target.value)}
            placeholder={`Ask ${assistantName || "assistant"} anything...`}
            className="flex-1 min-w-0 min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] border border-[var(--border-control)] focus:outline-none focus:ring-2 focus:ring-[var(--ring-focus)] focus:border-[var(--ring-focus)]"
          />
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={isProcessing || !textInput.trim()}
            aria-label={isProcessing ? "Thinking" : "Send command"}
            className="shrink-0"
          >
            <FiSend className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">
              {isProcessing ? "Thinking..." : "Send"}
            </span>
          </Button>
        </form>
      </div>
    </div>
  );
};

export default VoiceControls;
