import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  LabelHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from "react";

export type ActionVariant = "primary" | "quiet" | "danger";

export function ButtonBase({
  variant = "quiet",
  className = "",
  busy = false,
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ActionVariant;
  busy?: boolean;
}) {
  return (
    <button
      {...props}
      className={`ss-button ss-button--${variant} ${className}`.trim()}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
    >
      {children}
    </button>
  );
}

export function LinkBase({
  className = "",
  variant = "quiet",
  children,
  ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  variant?: ActionVariant;
}) {
  return (
    <a
      {...props}
      className={`ss-button ss-button--${variant} ${className}`.trim()}
    >
      {children}
    </a>
  );
}

export function InputBase({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`ss-input ${className}`.trim()} />;
}

export function SearchInput({
  className = "",
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  return (
    <input
      {...props}
      type="search"
      className={`ss-input ss-search-input ${className}`.trim()}
    />
  );
}

export function IconButton({
  label,
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
}) {
  return (
    <button
      {...props}
      className={`ss-icon-button ${className}`.trim()}
      aria-label={label}
    >
      {children}
    </button>
  );
}

export function SelectBase({
  className = "",
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...props} className={`ss-select ${className}`.trim()}>
      {children}
    </select>
  );
}

export function ChoiceBase({
  label,
  type,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  type: "checkbox" | "radio";
  label: ReactNode;
}) {
  return (
    <label className="ss-choice">
      <input {...props} type={type} />
      <span>{label}</span>
    </label>
  );
}

export function CheckboxBase(
  props: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
    label: ReactNode;
  },
) {
  return <ChoiceBase {...props} type="checkbox" />;
}

export function RadioBase(
  props: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
    label: ReactNode;
  },
) {
  return <ChoiceBase {...props} type="radio" />;
}

export function SwitchBase({
  label,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "role"> & {
  label: ReactNode;
}) {
  return (
    <label className="ss-switch">
      <input {...props} type="checkbox" role="switch" />
      <span className="ss-switch__track" aria-hidden="true" />
      <span>{label}</span>
    </label>
  );
}

export function FieldLabel({
  className = "",
  children,
  ...props
}: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label {...props} className={`ss-field-label ${className}`.trim()}>
      {children}
    </label>
  );
}
