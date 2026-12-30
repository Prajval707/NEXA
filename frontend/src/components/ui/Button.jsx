import React from "react";

const VARIANT_CLASSES = {
  primary:
    "bg-[#4F46E5] hover:bg-[#4338CA] text-[#F4F5FF] border border-[#818CF8]/50",
  listening:
    "bg-[#4FD1C5] hover:bg-[#3EC0B4] text-[#171A3A] border border-[#4FD1C5]",
  attention:
    "bg-[#FFB454] hover:bg-[#F5A33B] text-[#171A3A] border border-[#FFB454]",
  secondary:
    "bg-[#232750] hover:bg-[#2C3163] text-[#F4F5FF] border border-[rgba(244,245,255,0.40)]",
  ghost:
    "bg-transparent hover:bg-[#2C3163] text-[#F4F5FF] border border-transparent hover:border-[rgba(244,245,255,0.40)]",
  danger:
    "bg-[#232750] hover:bg-[#F87171]/20 text-[#FCA5A5] border border-[#F87171]/60",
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
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4FD1C5] disabled:opacity-50 disabled:cursor-not-allowed ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;
