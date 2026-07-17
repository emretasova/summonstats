import type { ReactNode } from "react";

type StateMessageProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  safeCode?: string;
  tone?: "neutral" | "progress" | "warning" | "danger";
  live?: "off" | "polite" | "assertive";
};

function StateMessage({
  title,
  description,
  action,
  safeCode,
  tone = "neutral",
  live = "off",
  variant,
}: StateMessageProps & { variant: "banner" | "inline" | "panel" }) {
  return (
    <section
      className={`ss-state ss-state--${tone} ss-state--${variant}`}
      role={tone === "danger" ? "alert" : "status"}
      aria-live={live === "off" ? undefined : live}
    >
      <div>
        {variant === "panel" ? <h2>{title}</h2> : <strong>{title}</strong>}
        {description ? <p>{description}</p> : null}
      </div>
      {safeCode ? <code className="ss-state__code">{safeCode}</code> : null}
      {action ? <div className="ss-state__action">{action}</div> : null}
    </section>
  );
}

export function DataStateBanner(props: StateMessageProps) {
  return <StateMessage {...props} variant="banner" />;
}
export function InlineState(props: StateMessageProps) {
  return <StateMessage {...props} variant="inline" />;
}
export function PanelState(props: StateMessageProps) {
  return <StateMessage {...props} variant="panel" />;
}
export function EmptyState(props: Omit<StateMessageProps, "tone">) {
  return <PanelState {...props} tone="neutral" />;
}
export function ErrorSummary(props: Omit<StateMessageProps, "tone" | "live">) {
  return <PanelState {...props} tone="danger" live="assertive" />;
}
export function RefreshProgress(
  props: Omit<StateMessageProps, "tone" | "live">,
) {
  return <DataStateBanner {...props} tone="progress" live="polite" />;
}
export function CapabilityGate(props: Omit<StateMessageProps, "tone">) {
  return <PanelState {...props} tone="warning" />;
}
export function SignedOutGate(props: Omit<StateMessageProps, "tone">) {
  return <PanelState {...props} tone="warning" />;
}
