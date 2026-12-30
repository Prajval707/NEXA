import React, { useEffect, useState } from "react";
import { FiClock, FiHome, FiLogOut, FiMenu, FiSliders, FiX } from "react-icons/fi";
import Button from "./ui/Button";
import ThemeToggle from "./ui/ThemeToggle";

const SidebarContent = ({
  activeRoute = "home",
  historyCount,
  showHistory,
  onHome,
  onCustomize,
  onToggleHistory,
  onLogout,
  onCloseMobile,
  showCloseButton = false,
}) => {
  return (
    <div className="flex flex-col h-full">
      <div className="h-16 px-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div
            aria-hidden="true"
            className="w-9 h-9 rounded-xl bg-[var(--accent-solid)] text-[var(--accent-solid-ink)] flex items-center justify-center font-bold text-sm shrink-0"
            style={{ fontFamily: "Sora, sans-serif" }}
          >
            N
          </div>
          <span
            className="font-bold text-base tracking-tight text-[var(--text-primary)] truncate"
            style={{ fontFamily: "Sora, sans-serif" }}
          >
            NEXA
          </span>
        </div>

        {showCloseButton && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] border border-[var(--border-control)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ring-focus)]"
          >
            <FiX className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav
        aria-label="Main navigation"
        className="flex-1 px-3 py-4 flex flex-col gap-1.5"
      >
        {onHome && (
          <button
            type="button"
            onClick={() => {
              onCloseMobile?.();
              onHome();
            }}
            className={`w-full min-h-[44px] px-3 py-2.5 rounded-xl text-left text-sm font-medium flex items-center gap-3 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ring-focus)] ${
              activeRoute === "home"
                ? "bg-[var(--accent-solid)] text-[var(--accent-solid-ink)]"
                : "text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]"
            }`}
          >
            <FiHome className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Home</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            onCloseMobile?.();
            onCustomize();
          }}
          className={`w-full min-h-[44px] px-3 py-2.5 rounded-xl text-left text-sm font-medium flex items-center gap-3 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ring-focus)] ${
            activeRoute === "customize"
              ? "bg-[var(--accent-solid)] text-[var(--accent-solid-ink)]"
              : "text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]"
          }`}
        >
          <FiSliders className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Customize</span>
        </button>

        {onToggleHistory && (
          <button
            type="button"
            aria-expanded={showHistory}
            onClick={() => {
              onCloseMobile?.();
              onToggleHistory();
            }}
            className={`w-full min-h-[44px] px-3 py-2.5 rounded-xl text-left text-sm font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ring-focus)] ${
              showHistory
                ? "bg-[var(--accent-solid)] text-[var(--accent-solid-ink)]"
                : "text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]"
            }`}
          >
            <span className="flex items-center gap-3">
              <FiClock className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>History</span>
            </span>
            {historyCount > 0 && (
              <span
                className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                  showHistory
                    ? "bg-[var(--accent-solid-ink)]/15 text-[var(--accent-solid-ink)]"
                    : "bg-[var(--bg-canvas)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
                }`}
              >
                {historyCount}
              </span>
            )}
          </button>
        )}
      </nav>

      <div className="px-3 py-4 border-t border-[var(--border-subtle)] flex flex-col gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            onCloseMobile?.();
            onLogout();
          }}
          className="w-full min-h-[44px] px-3 py-2.5 rounded-xl text-left text-sm font-medium text-[var(--accent-danger)] hover:bg-[var(--accent-danger-bg)] flex items-center gap-3 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ring-focus)]"
        >
          <FiLogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
};

const AppSidebar = ({
  activeRoute = "home",
  historyCount = 0,
  showHistory = false,
  onHome,
  onToggleHistory,
  onCustomize,
  onLogout,
}) => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setMobileNavOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileNavOpen]);

  return (
    <>
      {/* Desktop fixed left sidebar */}
      <aside
        aria-label="Sidebar navigation"
        className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-60 bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] z-30"
      >
        <SidebarContent
          activeRoute={activeRoute}
          historyCount={historyCount}
          showHistory={showHistory}
          onHome={onHome}
          onCustomize={onCustomize}
          onToggleHistory={onToggleHistory}
          onLogout={onLogout}
        />
      </aside>

      {/* Desktop topbar */}
      <header className="hidden lg:flex fixed top-0 left-60 right-0 h-16 px-6 items-center justify-end border-b border-[var(--border-subtle)] bg-[var(--bg-header)] backdrop-blur-md z-20">
        <ThemeToggle />
      </header>

      {/* Mobile & tablet compact header */}
      <header className="lg:hidden sticky top-0 w-full shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-header)] backdrop-blur-md z-30">
        <div className="px-4 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileNavOpen}
              className="px-2.5"
            >
              <FiMenu className="w-5 h-5" aria-hidden="true" />
            </Button>
            <span
              className="font-bold text-base tracking-tight text-[var(--text-primary)] truncate"
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              NEXA
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Mobile & tablet slide-in left navigation drawer */}
      {mobileNavOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            aria-hidden="true"
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-[var(--bg-overlay)] backdrop-blur-xs"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            className="relative z-10 h-full w-72 max-w-[82vw] bg-[var(--bg-surface)] border-r border-[var(--border-control)] shadow-2xl pb-[env(safe-area-inset-bottom)]"
          >
            <SidebarContent
              activeRoute={activeRoute}
              historyCount={historyCount}
              showHistory={showHistory}
              onHome={onHome}
              onCustomize={onCustomize}
              onToggleHistory={onToggleHistory}
              onLogout={onLogout}
              onCloseMobile={() => setMobileNavOpen(false)}
              showCloseButton
            />
          </aside>
        </div>
      )}
    </>
  );
};

export default AppSidebar;
