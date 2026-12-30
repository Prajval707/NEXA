import React from "react";
import { Link } from "react-router-dom";
import ThemeToggle from "../ui/ThemeToggle";

const AuthShell = ({
  title,
  subtitle,
  children,
  footerPrompt,
  footerLinkLabel,
  footerLinkTo,
}) => {
  return (
    <div className="min-h-dvh w-full bg-[var(--bg-canvas)] text-[var(--text-primary)] relative overflow-hidden flex items-center justify-center px-4 py-8">
      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      <main className="relative z-10 w-full max-w-[440px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 sm:p-8 shadow-xl flex flex-col gap-6">
        <div className="flex flex-col items-center text-center gap-3">
          <div
            aria-hidden="true"
            className="w-12 h-12 rounded-2xl bg-[var(--accent-solid)] text-[var(--accent-solid-ink)] flex items-center justify-center font-bold text-lg shadow-sm"
            style={{ fontFamily: "Sora, sans-serif" }}
          >
            N
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--text-secondary)]">
              NEXA
            </p>
            <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight mt-1">
              {title}
            </h1>
            {subtitle && (
              <p className="text-sm text-[var(--text-secondary)] mt-1">{subtitle}</p>
            )}
          </div>
        </div>

        {children}

        <div className="h-px bg-[var(--border-subtle)]" aria-hidden="true" />

        <p className="text-sm text-center text-[var(--text-secondary)]">
          {footerPrompt}{" "}
          <Link
            to={footerLinkTo}
            className="font-semibold text-[var(--text-primary)] hover:opacity-80 underline underline-offset-4 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring-focus)]"
          >
            {footerLinkLabel}
          </Link>
        </p>
      </main>
    </div>
  );
};

export default AuthShell;
