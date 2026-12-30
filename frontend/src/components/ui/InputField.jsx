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
              : "text-sm font-medium text-[var(--text-primary)] tracking-tight"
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
          className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--bg-input)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] border border-[var(--border-control)] focus:outline-none focus:ring-2 focus:ring-[var(--ring-focus)] focus:border-[var(--ring-focus)] transition-colors ${
            isPassword ? "pr-12" : ""
          } ${inputClassName}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute top-1/2 right-1.5 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ring-focus)]"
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
        <p className="text-xs text-[var(--text-secondary)]">{helperText}</p>
      )}
      {error && (
        <p role="alert" className="text-xs font-medium text-[var(--accent-danger)]">
          {error}
        </p>
      )}
    </div>
  );
};

export default InputField;
