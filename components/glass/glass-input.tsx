"use client";

import {
  Children,
  forwardRef,
  isValidElement,
  useId,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown } from "lucide-react";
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

interface ParsedOption {
  value: string;
  label: string;
  disabled: boolean;
}

const fieldSurfaceClass =
  "w-full min-h-11 rounded-[var(--radius-sm)] border border-[var(--glass-border-strong)] bg-[var(--glass-bg-solid)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] shadow-[inset_0_1px_2px_rgba(15,23,42,0.06)] transition-colors duration-150 focus:border-[var(--accent-primary)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60";

function flattenOptionText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(flattenOptionText).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return flattenOptionText(node.props.children);
  }
  return "";
}

function extractOptions(children: ReactNode): ParsedOption[] {
  const result: ParsedOption[] = [];
  Children.forEach(children, (child) => {
    if (!child) return;
    if (Array.isArray(child)) {
      result.push(...extractOptions(child));
      return;
    }
    if (!isValidElement(child)) return;

    const el = child as ReactElement<{
      value?: string | number;
      disabled?: boolean;
      children?: ReactNode;
    }>;

    if (el.type === "option") {
      const label = flattenOptionText(el.props.children);
      const value =
        el.props.value !== undefined ? String(el.props.value) : label;
      result.push({
        value,
        label,
        disabled: Boolean(el.props.disabled),
      });
    } else if (el.props.children) {
      result.push(...extractOptions(el.props.children));
    }
  });
  return result;
}

function FieldWrapper({
  id,
  label,
  required,
  helperText,
  error,
  containerClassName,
  children,
}: BaseFieldProps & { id: string; children: ReactNode }) {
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

/** Liquid Glass select dropdown matching frosted surfaces across light and dark themes. */
export const GlassSelect = forwardRef<HTMLButtonElement, GlassSelectProps>(
  function GlassSelect(
    {
      label,
      helperText,
      error,
      required,
      id,
      name,
      value,
      defaultValue,
      disabled,
      onChange,
      className,
      containerClassName,
      children,
      "aria-label": ariaLabel,
    },
    ref,
  ) {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const listboxId = `${fieldId}-listbox`;
    const describedBy = error
      ? `${fieldId}-error`
      : helperText
        ? `${fieldId}-helper`
        : undefined;

    const options = extractOptions(children);
    const [internalValue, setInternalValue] = useState(() =>
      defaultValue !== undefined ? String(defaultValue) : (options[0]?.value ?? ""),
    );
    const [open, setOpen] = useState(false);

    const currentValue = value !== undefined ? String(value) : internalValue;
    const selectedOption =
      options.find((opt) => opt.value === currentValue) ?? options[0] ?? null;

    function selectValue(nextValue: string) {
      if (value === undefined) {
        setInternalValue(nextValue);
      }
      setOpen(false);
      onChange?.({
        target: { value: nextValue, name: name ?? "" },
        currentTarget: { value: nextValue, name: name ?? "" },
      } as ChangeEvent<HTMLSelectElement>);
    }

    function handleTriggerKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
      if (disabled || options.length === 0) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!open) {
          setOpen(true);
          return;
        }
        const enabled = options.filter((o) => !o.disabled);
        if (enabled.length === 0) return;
        const idx = enabled.findIndex((o) => o.value === currentValue);
        const delta = e.key === "ArrowDown" ? 1 : -1;
        const nextIdx =
          idx === -1 ? 0 : (idx + delta + enabled.length) % enabled.length;
        const next = enabled[nextIdx];
        if (next) selectValue(next.value);
      }
    }

    return (
      <FieldWrapper
        id={fieldId}
        label={label}
        required={required}
        helperText={helperText}
        error={error}
        containerClassName={containerClassName}
      >
        {name ? <input type="hidden" name={name} value={currentValue} /> : null}
        <Popover.Root open={open} onOpenChange={(next) => !disabled && setOpen(next)}>
          <Popover.Trigger asChild>
            <button
              ref={ref}
              id={fieldId}
              type="button"
              role="combobox"
              disabled={disabled}
              aria-label={ariaLabel}
              aria-controls={listboxId}
              aria-expanded={open}
              aria-haspopup="listbox"
              aria-required={required || undefined}
              aria-invalid={error ? true : undefined}
              aria-describedby={describedBy}
              onKeyDown={handleTriggerKeyDown}
              className={cn(
                fieldSurfaceClass,
                "flex items-center justify-between gap-2 text-left cursor-pointer",
                error && "border-[var(--status-danger-text)]",
                className,
              )}
            >
              <span className="min-w-0 flex-1 truncate">
                {selectedOption?.label ?? "Select"}
              </span>
              <ChevronDown
                className={cn(
                  "size-4 shrink-0 text-[var(--text-muted)] transition-transform duration-150",
                  open && "rotate-180 text-[var(--accent-primary)]",
                )}
                aria-hidden="true"
              />
            </button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              id={listboxId}
              role="listbox"
              align="start"
              sideOffset={6}
              collisionPadding={12}
              onOpenAutoFocus={(e) => e.preventDefault()}
              onWheel={(e) => e.stopPropagation()}
              className="glass-surface-elevated pointer-events-auto z-[60] max-h-64 min-w-[var(--radix-popover-trigger-width)] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-[var(--radius-md)] p-1.5 shadow-xl"
            >
              {options.length === 0 ? (
                <p className="px-3 py-2 text-xs text-[var(--text-muted)]">
                  No options available
                </p>
              ) : (
                <div className="flex flex-col gap-0.5">
                  {options.map((opt) => {
                    const selected = opt.value === currentValue;
                    return (
                      <button
                        key={`${opt.value}-${opt.label}`}
                        type="button"
                        role="option"
                        disabled={opt.disabled}
                        aria-selected={selected}
                        onClick={() => !opt.disabled && selectValue(opt.value)}
                        className={cn(
                          "flex min-h-10 w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-left text-sm transition-colors cursor-pointer",
                          selected
                            ? "bg-[var(--accent-primary)] font-medium text-[var(--accent-primary-text)] shadow-xs"
                            : "text-[var(--text-primary)] hover:bg-[var(--glass-bg-subtle)]",
                          opt.disabled && "cursor-not-allowed opacity-50",
                        )}
                      >
                        <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                        {selected ? (
                          <Check className="size-4 shrink-0" aria-hidden="true" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              )}
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </FieldWrapper>
    );
  },
);
