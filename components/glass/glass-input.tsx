import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";

interface BaseFieldProps {
  label: string;
  helperText?: string;
  error?: string;
  required?: boolean;
  containerClassName?: string;
}

export interface GlassInputProps
  extends BaseFieldProps,
    Omit<InputHTMLAttributes<HTMLInputElement>, "required"> {}

export interface GlassTextareaProps
  extends BaseFieldProps,
    Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "required"> {}

export interface GlassSelectProps
  extends BaseFieldProps,
    Omit<SelectHTMLAttributes<HTMLSelectElement>, "required"> {}

const fieldSurfaceClass =
  "w-full min-h-11 rounded-[var(--radius-sm)] border border-[var(--glass-border-strong)] bg-[var(--glass-bg-solid)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] shadow-[inset_0_1px_2px_rgba(15,23,42,0.06)] transition-colors duration-150 focus:border-[var(--accent-primary)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60";

function FieldWrapper({
  id,
  label,
  required,
  helperText,
  error,
  containerClassName,
  children,
}: BaseFieldProps & { id: string; children: React.ReactNode }) {
  const helperId = helperText ? `${id}-helper` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", containerClassName)}>
      <label
        htmlFor={id}
        className="text-sm font-medium text-[var(--text-primary)]"
      >
        {label}
        {required ? (
          <span className="ml-1 text-[var(--status-danger-text)]" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {children}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-medium text-[var(--status-danger-text)]"
        >
          {error}
        </p>
      ) : helperText ? (
        <p id={helperId} className="text-xs text-[var(--text-muted)]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}

/** Accessible labeled text input with inline validation feedback. */
export const GlassInput = forwardRef<HTMLInputElement, GlassInputProps>(
  function GlassInput(
    {
      label,
      helperText,
      error,
      required,
      id,
      className,
      containerClassName,
      ...props
    },
    ref,
  ) {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const describedBy = error
      ? `${fieldId}-error`
      : helperText
        ? `${fieldId}-helper`
        : undefined;

    return (
      <FieldWrapper
        id={fieldId}
        label={label}
        required={required}
        helperText={helperText}
        error={error}
        containerClassName={containerClassName}
      >
        <input
          ref={ref}
          id={fieldId}
          required={required}
          aria-required={required || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            fieldSurfaceClass,
            error && "border-[var(--status-danger-text)]",
            className,
          )}
          {...props}
        />
      </FieldWrapper>
    );
  },
);

/** Accessible labeled textarea control. */
export const GlassTextarea = forwardRef<HTMLTextAreaElement, GlassTextareaProps>(
  function GlassTextarea(
    {
      label,
      helperText,
      error,
      required,
      id,
      className,
      containerClassName,
      rows = 4,
      ...props
    },
    ref,
  ) {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const describedBy = error
      ? `${fieldId}-error`
      : helperText
        ? `${fieldId}-helper`
        : undefined;

    return (
      <FieldWrapper
        id={fieldId}
        label={label}
        required={required}
        helperText={helperText}
        error={error}
        containerClassName={containerClassName}
      >
        <textarea
          ref={ref}
          id={fieldId}
          rows={rows}
          required={required}
          aria-required={required || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            fieldSurfaceClass,
            "min-h-24 resize-y py-2.5",
            error && "border-[var(--status-danger-text)]",
            className,
          )}
          {...props}
        />
      </FieldWrapper>
    );
  },
);

/** Accessible labeled native select control. */
export const GlassSelect = forwardRef<HTMLSelectElement, GlassSelectProps>(
  function GlassSelect(
    {
      label,
      helperText,
      error,
      required,
      id,
      className,
      containerClassName,
      children,
      ...props
    },
    ref,
  ) {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const describedBy = error
      ? `${fieldId}-error`
      : helperText
        ? `${fieldId}-helper`
        : undefined;

    return (
      <FieldWrapper
        id={fieldId}
        label={label}
        required={required}
        helperText={helperText}
        error={error}
        containerClassName={containerClassName}
      >
        <select
          ref={ref}
          id={fieldId}
          required={required}
          aria-required={required || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            fieldSurfaceClass,
            error && "border-[var(--status-danger-text)]",
            className,
          )}
          {...props}
        >
          {children}
        </select>
      </FieldWrapper>
    );
  },
);
