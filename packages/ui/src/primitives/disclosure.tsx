import type { HTMLAttributes, ReactNode } from "react";

export function TabsList({
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...props} className="ss-tabs" role="tablist">
      {children}
    </div>
  );
}

export function TabButton({
  selected,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { selected: boolean }) {
  return (
    <button
      {...props}
      type="button"
      className="ss-tab"
      role="tab"
      aria-selected={selected}
    >
      {children}
    </button>
  );
}

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "positive" | "warning" | "negative" | "accent";
  children: ReactNode;
}) {
  return <span className={`ss-badge ss-badge--${tone}`}>{children}</span>;
}

export function Tooltip({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <span className="ss-tooltip" tabIndex={0} aria-label={label}>
      {children}
      <span className="ss-tooltip__content" role="tooltip">
        {label}
      </span>
    </span>
  );
}

export function DialogBase({
  title,
  children,
  variant = "dialog",
  ...props
}: React.DialogHTMLAttributes<HTMLDialogElement> & {
  title: string;
  variant?: "dialog" | "drawer";
}) {
  return (
    <dialog {...props} className={`ss-dialog ss-dialog--${variant}`}>
      <h2>{title}</h2>
      {children}
    </dialog>
  );
}

export function DrawerBase(
  props: React.DialogHTMLAttributes<HTMLDialogElement> & { title: string },
) {
  return <DialogBase {...props} variant="drawer" />;
}

export function PopoverBase({
  summary,
  children,
  className = "",
}: {
  summary: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <details className={`ss-popover ${className}`.trim()}>
      <summary>{summary}</summary>
      <div className="ss-popover__content">{children}</div>
    </details>
  );
}

export function MenuBase({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <menu className="ss-menu" aria-label={label}>
      {children}
    </menu>
  );
}
