import { Skeleton } from "@summonstats/ui";

import { LocalizedLoadingLabel } from "@web/features/system/SystemStatePage";

export default function LocalizedLoading() {
  return (
    <main
      className="page-width inner-page ss-public-page"
      aria-busy="true"
      aria-live="polite"
    >
      <LocalizedLoadingLabel />
      <div className="ss-loading-stack">
        <Skeleton />
        <Skeleton />
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    </main>
  );
}
