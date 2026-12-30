import React from "react";

const VARIANT_CLASSES = {
  primary:
    "bg-[var(--accent-solid)] hover:bg-[var(--accent-solid-hover)] text-[var(--accent-solid-ink)] border border-[var(--accent-solid)]",
  listening:
    "bg-[var(--accent-solid)] hover:bg-[var(--accent-solid-hover)] text-[var(--accent-solid-ink)] border border-[var(--accent-solid)]",
  attention:
    "bg-[var(--accent-attention-bg)] hover:bg-[var(--accent-attention)]/20 text-[var(--accent-attention)] border border-[var(--accent-attention)]",
  secondary:
    "bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] border border-[var(--border-control)]",
  ghost:
    "bg-transparent hover:bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] border border-transparent hover:border-[var(--border-control)]",
  danger:
    "bg-[var(--accent-danger-bg)] hover:bg-[var(--accent-danger)]/20 text-[var(--accent-danger)] border border-[var(--accent-danger)]/70",
};

const SIZE_CLASSES = {
  sm: "min-h-[38px] px-3 py-1.5 text-xs",
  md: "min-h-[44px] px-4 py-2 text-sm",
  lg: "min-h-[48px] px-5 py-2.5 text-base",
};

const Button = ({
  children,
  variant = "primary",
  size = "md",
  type = "button",
  className = "",
  ...props
}) => {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring-focus)] disabled:opacity-50 disabled:cursor-not-allowed ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;
