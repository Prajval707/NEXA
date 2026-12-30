import React from "react";

const VARIANT_CLASSES = {
  error:
    "border border-[var(--accent-danger)]/70 bg-[var(--accent-danger-bg)] text-[var(--accent-danger)]",
  attention:
    "border border-[var(--accent-attention)]/70 bg-[var(--accent-attention-bg)] text-[var(--accent-attention)]",
  info: "border border-[var(--accent-listening)]/70 bg-[var(--accent-listening-bg)] text-[var(--accent-listening)]",
};

const AlertBanner = ({
  children,
  variant = "error",
  className = "",
  role = "alert",
}) => {
  if (!children) return null;

  return (
    <div
      role={role}
      className={`w-full rounded-xl px-4 py-3 text-sm font-medium ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.error
      } ${className}`}
    >
      {children}
    </div>
  );
};

export default AlertBanner;
