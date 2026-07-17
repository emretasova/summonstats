import type { ReactNode } from "react";

type LayoutProps = { children: ReactNode; className?: string };

function Layout({
  recipe,
  children,
  className = "",
}: LayoutProps & { recipe: string }) {
  return (
    <div className={`ss-layout ss-layout--${recipe} ${className}`.trim()}>
      {children}
    </div>
  );
}

export function MarketingSceneLayout(props: LayoutProps) {
  return <Layout {...props} recipe="marketing-scene" />;
}
export function AnalyticsGridLayout(props: LayoutProps) {
  return <Layout {...props} recipe="analytics-grid" />;
}
export function HeroInspectorLayout(props: LayoutProps) {
  return <Layout {...props} recipe="hero-inspector" />;
}
export function DenseTableLayout(props: LayoutProps) {
  return <Layout {...props} recipe="dense-table" />;
}
export function VersusLayout(props: LayoutProps) {
  return <Layout {...props} recipe="versus" />;
}
export function AccountWorkspaceLayout(props: LayoutProps) {
  return <Layout {...props} recipe="account-workspace" />;
}
export function AdminWorkspaceLayout(props: LayoutProps) {
  return <Layout {...props} recipe="admin-workspace" />;
}
