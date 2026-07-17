import type { ReactNode } from "react";

import { getDocumentAttributes, siteMetadata } from "@web/app-shell/document";

import "@summonstats/ui/styles.css";
import "@web/app-shell/app-shell.css";
import "@web/styles/frontend.css";

export const metadata = siteMetadata;

export default function RootLayout({ children }: { children: ReactNode }) {
  const documentAttributes = getDocumentAttributes("en", "demo");
  return (
    <html {...documentAttributes}>
      <body>{children}</body>
    </html>
  );
}
