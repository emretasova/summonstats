import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DesignLab } from "@web/design-lab/DesignLab";
import { isDesignLabAvailable } from "@web/design-lab/access";

export const metadata: Metadata = {
  title: "Design Lab",
  robots: { index: false, follow: false },
};

export default function DesignLabPage() {
  if (!isDesignLabAvailable(process.env.NODE_ENV)) notFound();
  return <DesignLab />;
}
