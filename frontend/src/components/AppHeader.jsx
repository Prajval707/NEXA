import React, { useEffect, useRef, useState } from "react";
import { FiClock, FiLogOut, FiMenu, FiSliders, FiX } from "react-icons/fi";
import Button from "./ui/Button";
import ThemeToggle from "./ui/ThemeToggle";

const AppHeader = ({
  assistantName,
  historyCount = 0,
  showHistory,
  onToggleHistory,
  onCustomize,
  onLogout,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    };
    const handlePointerDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [menuOpen]);

  return (
    <header className="w-full shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-header)] backdrop-blur-md z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            aria-hidden="true"
            className="w-9 h-9 rounded-xl bg-[var(--accent-solid)] text-[var(--accent-solid-ink)] flex items-center justify-center font-bold text-sm shrink-0"
            style={{ fontFamily: "Sora, sans-serif" }}
          >
            N
          </div>
          <div className="min-w-0">
            <span
              className="font-bold text-base sm:text-lg tracking-tight text-[var(--text-primary)] block leading-tight"
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              NEXA
            </span>
            {assistantName && (
              <span className="text-xs text-[var(--text-secondary)] truncate block">
                Assistant: {assistantName}
              </span>
            )}
          </div>
        </div>

        {/* Desktop actions */}
        <div className="hidden md:flex items-center gap-2.5">
          <ThemeToggle />
          <Button
            variant="secondary"
            size="sm"
            onClick={onToggleHistory}
            aria-expanded={showHistory}
            className="lg:hidden"
          >
            <FiClock className="w-4 h-4" aria-hidden="true" />
            <span>History{historyCount > 0 ? ` (${historyCount})` : ""}</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={onCustomize}>
            <FiSliders className="w-4 h-4" aria-hidden="true" />
            <span>Customize</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={onLogout}>
            <FiLogOut className="w-4 h-4" aria-hidden="true" />
            <span>Logout</span>
          </Button>
        </div>

        {/* Mobile actions: ThemeToggle + History + Menu (Customize & Logout) */}
        <div className="flex md:hidden items-center gap-1.5 relative" ref={menuRef}>
          <ThemeToggle />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setMenuOpen(false);
              onToggleHistory();
            }}
            aria-expanded={showHistory}
            aria-label={`History (${historyCount} items)`}
          >
            <FiClock className="w-4 h-4" aria-hidden="true" />
            <span>History{historyCount > 0 ? ` (${historyCount})` : ""}</span>
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-controls="mobile-header-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="px-2.5"
          >
            {menuOpen ? (
              <FiX className="w-5 h-5" aria-hidden="true" />
            ) : (
              <FiMenu className="w-5 h-5" aria-hidden="true" />
            )}
          </Button>

          {menuOpen && (
            <div
              id="mobile-header-menu"
              role="menu"
              aria-label="Account and assistant menu"
              className="absolute right-0 top-12 w-52 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-control)] shadow-2xl p-2 flex flex-col gap-1 z-50"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onCustomize();
                }}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl text-left text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] flex items-center gap-2.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ring-focus)]"
              >
                <FiSliders className="w-4 h-4" aria-hidden="true" />
                <span>Customize</span>
              </button>
              <div className="h-px bg-[var(--border-subtle)] my-0.5" aria-hidden="true" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onLogout();
                }}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl text-left text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] flex items-center gap-2.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ring-focus)]"
              >
                <FiLogOut className="w-4 h-4" aria-hidden="true" />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default AppHeader;
