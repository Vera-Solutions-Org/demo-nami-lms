import Link from "next/link";
import { Suspense } from "react";
import { currentPersona } from "@/lib/session";
import { PersonaMenu } from "./persona-menu";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <path d="M3 17c3-4 6-4 9 0s6 4 9 0" />
          <path d="M3 11c3-4 6-4 9 0s6 4 9 0" opacity=".55" />
        </svg>
      </span>
      <span className="leading-tight">
        <span className="block font-serif text-lg font-semibold tracking-tight">Stepladder</span>
        <span className="block text-xs text-muted-foreground">Launchpad Works</span>
      </span>
    </Link>
  );
}

// The header is in the root layout, which must not read data. The persona chip reads a cookie,
// so it lives in its own Suspense boundary.
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <Suspense fallback={<div className="h-9 w-40" />}>
          <CurrentPersona />
        </Suspense>
      </div>
    </header>
  );
}

async function CurrentPersona() {
  const persona = await currentPersona();
  return persona ? <PersonaMenu persona={persona} /> : null;
}
