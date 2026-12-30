import React from "react";

const VARIANT_CLASSES = {
  error: "border-[#F87171]/70 bg-[#232750] text-[#FCA5A5]",
  attention: "border-[#FFB454]/70 bg-[#232750] text-[#FFB454]",
  info: "border-[#4FD1C5]/60 bg-[#232750] text-[#4FD1C5]",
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
      className={`w-full rounded-xl border px-4 py-3 text-sm font-medium ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.error
      } ${className}`}
    >
      {children}
    </div>
  );
};

export default AlertBanner;
