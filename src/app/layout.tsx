import type { Metadata } from "next";
import "./globals.css";
import { UserProvider } from "@/components/UserContext";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "TraceBack PIR — Post-Incident Review Platform",
  description:
    "Centralized post-incident reviews, unified timelines, structured RCA, and verified action tracking.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans">
        <UserProvider>
          <AppShell>{children}</AppShell>
        </UserProvider>
      </body>
    </html>
  );
}
