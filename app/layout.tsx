import type { Metadata } from "next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import { SiteHeader } from "@/components/app/site-header";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({ variable: "--font-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-serif", subsets: ["latin"], axes: ["opsz"] });

export const metadata: Metadata = {
  title: { default: "Stepladder · Launchpad Works", template: "%s · Stepladder" },
  description: "Demo LMS for an AIDLC workshop. Fictional organisation and data.",
};

// The layout reads no data (Cache Components: uncached reads in a layout block navigation).
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">{children}</main>
        <footer className="border-t py-5 text-center text-xs text-muted-foreground">
          Demo only. Launchpad Works and every person in this app are fictional.
        </footer>
        <Toaster position="bottom-right" />
      </body>
    </html>
  );
}
