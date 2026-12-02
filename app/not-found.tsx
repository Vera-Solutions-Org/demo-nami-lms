import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto grid max-w-md place-items-center py-16 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-brand-soft text-accent-foreground">
        <Compass className="size-7" />
      </span>
      <h1 className="mt-5 font-serif text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-muted-foreground">This page doesn&apos;t exist, or the course isn&apos;t available.</p>
      <Button asChild className="mt-6 h-10 px-5">
        <Link href="/">Go home</Link>
      </Button>
    </div>
  );
}
