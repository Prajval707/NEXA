import React from "react";
import { Link } from "react-router-dom";

const AuthShell = ({
  title,
  subtitle,
  children,
  footerPrompt,
  footerLinkLabel,
  footerLinkTo,
}) => {
  return (
    <div className="min-h-dvh w-full bg-[#171A3A] text-[#F4F5FF] relative overflow-hidden flex items-center justify-center px-4 py-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[520px] h-[520px] rounded-full bg-[#4F46E5]/15 blur-3xl"
      />

      <main className="relative z-10 w-full max-w-[440px] rounded-2xl bg-[#232750] border border-[rgba(244,245,255,0.14)] p-6 sm:p-8 shadow-2xl flex flex-col gap-6">
        <div className="flex flex-col items-center text-center gap-3">
          <div
            aria-hidden="true"
            className="w-12 h-12 rounded-2xl bg-[#4F46E5] border border-[#4FD1C5]/60 flex items-center justify-center font-bold text-[#F4F5FF] text-lg shadow-lg"
            style={{ fontFamily: "Sora, sans-serif" }}
          >
            N
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#4FD1C5]">
              NEXA
            </p>
            <h1 className="text-2xl font-bold text-[#F4F5FF] tracking-tight mt-1">
              {title}
            </h1>
            {subtitle && (
              <p className="text-sm text-[#B8BDE0] mt-1">{subtitle}</p>
            )}
          </div>
        </div>

        {children}

        <div className="h-px bg-[rgba(244,245,255,0.14)]" aria-hidden="true" />

        <p className="text-sm text-center text-[#B8BDE0]">
          {footerPrompt}{" "}
          <Link
            to={footerLinkTo}
            className="font-semibold text-[#4FD1C5] hover:text-[#7CE4DA] underline underline-offset-4 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4FD1C5]"
          >
            {footerLinkLabel}
          </Link>
        </p>
      </main>
    </div>
  );
};

export default AuthShell;
