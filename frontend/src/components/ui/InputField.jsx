import React, { useId, useState } from "react";
import { IoIosEye, IoIosEyeOff } from "react-icons/io";

const InputField = ({
  label,
  hideLabel = false,
  type = "text",
  error = "",
  helperText = "",
  className = "",
  inputClassName = "",
  id: providedId,
  ...props
}) => {
  const generatedId = useId();
  const id = providedId || generatedId;
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === "password";
  const resolvedType = isPassword && showPassword ? "text" : type;

  return (
    <div className={`w-full flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className={
            hideLabel
              ? "sr-only"
              : "text-sm font-medium text-[#F4F5FF] tracking-tight"
          }
        >
          {label}
        </label>
      )}
      <div className="relative w-full">
        <input
          id={id}
          type={resolvedType}
          aria-invalid={Boolean(error)}
          className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#171A3A] text-[#F4F5FF] placeholder:text-[#B8BDE0]/70 border border-[rgba(244,245,255,0.40)] focus:outline-none focus:ring-2 focus:ring-[#4FD1C5] focus:border-[#4FD1C5] transition-colors ${
            isPassword ? "pr-12" : ""
          } ${inputClassName}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute top-1/2 right-1.5 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#B8BDE0] hover:text-[#F4F5FF] hover:bg-[#2C3163] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#4FD1C5]"
          >
            {showPassword ? (
              <IoIosEyeOff className="w-5 h-5" aria-hidden="true" />
            ) : (
              <IoIosEye className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        )}
      </div>
      {helperText && !error && (
        <p className="text-xs text-[#B8BDE0]">{helperText}</p>
      )}
      {error && (
        <p role="alert" className="text-xs text-[#FCA5A5]">
          {error}
        </p>
      )}
    </div>
  );
};

export default InputField;
