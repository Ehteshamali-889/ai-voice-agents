"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/call", "Try a call"],
  ["/rules", "Routing rules"],
  ["/logs", "Call logs"],
  ["/operator", "Operator"],
] as const;

export function Nav() {
  const path = usePathname();
  return (
    <nav aria-label="Main">
      <Link href="/" className="brand">
        Voice Agents
      </Link>
      {LINKS.map(([href, label]) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
