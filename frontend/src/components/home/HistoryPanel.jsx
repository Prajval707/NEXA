import React, { useEffect, useState } from "react";
import { FiTrash2, FiX } from "react-icons/fi";
import AlertBanner from "../ui/AlertBanner";
import Button from "../ui/Button";

function formatTimestamp(ts) {
  if (!ts) return "";
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const HistoryBody = ({
  history,
  assistantName,
  actionError,
  onDeleteItem,
  onClearAll,
  onClose,
  showCloseButton = false,
  headingId,
}) => {
  const [confirmingClear, setConfirmingClear] = useState(false);
  const newestFirst = [...history].reverse();

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[rgba(244,245,255,0.14)] flex items-center justify-between gap-2 shrink-0">
        <h2
          id={headingId}
          className="text-base font-bold text-[#F4F5FF] tracking-tight"
        >
          History
        </h2>

        <div className="flex items-center gap-2">
          {history.length > 0 && !confirmingClear && (
            <Button
              variant="danger"
              size="sm"
              onClick={() => setConfirmingClear(true)}
            >
              Clear All
            </Button>
          )}
          {showCloseButton && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close history"
              className="w-10 h-10 rounded-xl inline-flex items-center justify-center text-[#B8BDE0] hover:text-[#F4F5FF] hover:bg-[#2C3163] border border-[rgba(244,245,255,0.40)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4FD1C5]"
            >
              <FiX className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {confirmingClear && (
        <div
          role="region"
          aria-label="Confirm clear history"
          className="mx-4 mt-3 rounded-xl bg-[#171A3A] border border-[#FFB454]/60 p-3 flex flex-col gap-2.5 shrink-0"
        >
          <p className="text-xs text-[#FFB454] font-medium">
            Clear all {history.length} conversation item{history.length === 1 ? "" : "s"}?
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="danger"
              size="sm"
              onClick={async () => {
                setConfirmingClear(false);
                await onClearAll();
              }}
              className="flex-1"
            >
              Confirm Clear
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirmingClear(false)}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {actionError && (
        <div className="px-4 pt-3 shrink-0">
          <AlertBanner variant="error">{actionError}</AlertBanner>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-3">
        {newestFirst.length === 0 ? (
          <div className="rounded-xl bg-[#171A3A]/70 border border-[rgba(244,245,255,0.14)] p-4 text-sm text-[#B8BDE0] text-center">
            No conversations yet. Your voice and text commands will appear here.
          </div>
        ) : (
          newestFirst.map((item, revIdx) => {
            const originalIdx = history.length - 1 - revIdx;
            const timeLabel = formatTimestamp(item.timestamp);

            return (
              <article
                key={item._id || `${originalIdx}-${item.command}`}
                className="rounded-xl bg-[#171A3A] border border-[rgba(244,245,255,0.14)] p-3.5 flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold text-[#4FD1C5] break-words">
                    You: {item.command}
                  </p>
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item._id, originalIdx)}
                    aria-label={`Delete history item: ${item.command}`}
                    className="w-8 h-8 -mt-1 -mr-1 rounded-lg inline-flex items-center justify-center text-[#B8BDE0] hover:text-[#FCA5A5] hover:bg-[#232750] border border-transparent hover:border-[rgba(244,245,255,0.40)] shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4FD1C5]"
                  >
                    <FiTrash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <p className="text-sm text-[#F4F5FF] leading-snug break-words">
                  <span className="text-[#B8BDE0] font-medium">
                    {assistantName || "Assistant"}:{" "}
                  </span>
                  {item.response}
                </p>

                {timeLabel && (
                  <p className="text-[11px] text-[#B8BDE0]/80">{timeLabel}</p>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};

const HistoryPanel = ({
  isOpen,
  onClose,
  history,
  assistantName,
  actionError,
  onDeleteItem,
  onClearAll,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <>
      {/* Desktop docked sidebar */}
      <aside
        aria-label="Conversation history"
        className="hidden lg:flex lg:flex-col lg:w-[360px] xl:w-[380px] shrink-0 bg-[#232750]/80 border-l border-[rgba(244,245,255,0.14)] h-full min-h-0"
      >
        <HistoryBody
          history={history}
          assistantName={assistantName}
          actionError={actionError}
          onDeleteItem={onDeleteItem}
          onClearAll={onClearAll}
          onClose={onClose}
          headingId="desktop-history-heading"
        />
      </aside>

      {/* Mobile & tablet bottom sheet */}
      {isOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div
            aria-hidden="true"
            onClick={onClose}
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-history-heading"
            className="relative z-10 w-full max-h-[80dvh] rounded-t-2xl bg-[#232750] border-t border-[rgba(244,245,255,0.40)] shadow-2xl flex flex-col pb-[env(safe-area-inset-bottom)]"
          >
            <div className="w-full flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
              <div className="w-10 h-1 rounded-full bg-[rgba(244,245,255,0.28)]" />
            </div>
            <HistoryBody
              history={history}
              assistantName={assistantName}
              actionError={actionError}
              onDeleteItem={onDeleteItem}
              onClearAll={onClearAll}
              onClose={onClose}
              showCloseButton
              headingId="mobile-history-heading"
            />
          </div>
        </div>
      )}
    </>
  );
};

export default HistoryPanel;
