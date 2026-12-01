import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Stepladder · Launchpad Works",
  description: "Demo LMS for an AIDLC workshop. Fictional organisation and data.",
};

// The layout reads no data (Cache Components: uncached reads in a layout would block navigation).
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-muted/30">
        <header className="border-b bg-background">
          <div className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-3">
            <Link href="/" className="font-semibold">
              Stepladder <span className="font-normal text-muted-foreground">· Launchpad Works</span>
            </Link>
            <nav className="flex gap-4 text-sm text-muted-foreground">
              <Link href="/learner" className="hover:text-foreground">Learner</Link>
              <Link href="/facilitator" className="hover:text-foreground">Facilitator</Link>
              <Link href="/coordinator" className="hover:text-foreground">Coordinator</Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
        <footer className="border-t bg-background py-3 text-center text-xs text-muted-foreground">
          Demo only. Launchpad Works and every person in this app are fictional.
        </footer>
      </body>
    </html>
  );
}
