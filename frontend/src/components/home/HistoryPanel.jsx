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

const HistoryPanel = ({
  isOpen,
  onClose,
  history,
  assistantName,
  actionError,
  onDeleteItem,
  onClearAll,
}) => {
  const [confirmingClear, setConfirmingClear] = useState(false);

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

  if (!isOpen) return null;

  const newestFirst = [...history].reverse();

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[var(--bg-overlay)] backdrop-blur-xs"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="history-drawer-heading"
        className="relative z-10 h-full w-full max-w-[380px] bg-[var(--bg-surface)] border-l border-[var(--border-control)] shadow-2xl flex flex-col pb-[env(safe-area-inset-bottom)]"
      >
        <div className="px-4 sm:px-5 h-16 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 shrink-0">
          <h2
            id="history-drawer-heading"
            className="text-base font-bold text-[var(--text-primary)] tracking-tight"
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
            <button
              type="button"
              onClick={onClose}
              aria-label="Close history"
              className="w-10 h-10 rounded-xl inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] border border-[var(--border-control)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ring-focus)]"
            >
              <FiX className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {confirmingClear && (
          <div
            role="region"
            aria-label="Confirm clear history"
            className="mx-4 mt-3 rounded-xl bg-[var(--bg-canvas)] border-2 border-[var(--text-primary)] p-3 flex flex-col gap-2.5 shrink-0"
          >
            <p className="text-xs text-[var(--text-primary)] font-medium">
              Clear all {history.length} conversation item
              {history.length === 1 ? "" : "s"}?
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="primary"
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
            <div className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-4 text-sm text-[var(--text-secondary)] text-center">
              No conversations yet. Your voice and text commands will appear
              here.
            </div>
          ) : (
            newestFirst.map((item, revIdx) => {
              const originalIdx = history.length - 1 - revIdx;
              const timeLabel = formatTimestamp(item.timestamp);

              return (
                <article
                  key={item._id || `${originalIdx}-${item.command}`}
                  className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-3.5 flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-[var(--text-primary)] break-words">
                      You: {item.command}
                    </p>
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item._id, originalIdx)}
                      aria-label={`Delete history item: ${item.command}`}
                      className="w-8 h-8 -mt-1 -mr-1 rounded-lg inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] border border-transparent hover:border-[var(--border-control)] shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ring-focus)]"
                    >
                      <FiTrash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <p className="text-sm text-[var(--text-primary)] leading-snug break-words">
                    <span className="text-[var(--text-secondary)] font-medium">
                      {assistantName || "Assistant"}:{" "}
                    </span>
                    {item.response}
                  </p>

                  {timeLabel && (
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {timeLabel}
                    </p>
                  )}
                </article>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
};

export default HistoryPanel;
