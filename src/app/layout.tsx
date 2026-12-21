import type { Metadata, Viewport } from "next";
import "./globals.css";
import { UserProvider } from "@/components/UserContext";
import { AppShell } from "@/components/AppShell";
import { Analytics } from "@vercel/analytics/next";

export const metadata: Metadata = {
  title: "TraceBack PIR — Post-Incident Review Platform",
  description:
    "Centralized post-incident reviews, team findings, unified timelines, structured RCA, and verified action tracking.",
};

export const viewport: Viewport = {
  themeColor: "#0B57D0",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          rel="preload"
          href="/fonts/bricolage-grotesque-latin-700-normal.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/ibm-plex-sans-latin-400-normal.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <UserProvider>
          <AppShell>{children}</AppShell>
        </UserProvider>
        <Analytics />
      </body>
    </html>
  );
}
