import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Voice Agents — real-time AI call routing",
  description: "Open-source demo of real-time AI voice agents with call routing and warm transfer.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav>
          <Link href="/">Voice Agents</Link>
          <Link href="/call">Try a call</Link>
          <Link href="/rules">Routing rules</Link>
          <Link href="/logs">Call logs</Link>
          <Link href="/operator">Operator</Link>
        </nav>
        <main>{children}</main>
      </body>
    </html>
  );
}
