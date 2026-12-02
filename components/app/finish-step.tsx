"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { CheckCircle2, Flag, Loader2 } from "lucide-react";
import { completeCourseAction } from "@/app/learn/actions";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";

/**
 * What the learner sees at the end of the last page. Today: a Complete button.
 * This is the one place that changes when courses get an exam.
 */
export function FinishStep({ slug, completedAt }: { slug: string; completedAt: string | null }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (completedAt) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-2xl border border-success/30 bg-success/5 p-6 sm:flex-row sm:items-center">
        <CheckCircle2 className="size-8 shrink-0 text-success" />
        <div className="flex-1">
          <p className="font-medium">You completed this course on {formatDate(new Date(completedAt))}.</p>
          <p className="text-sm text-muted-foreground">You can read it again any time.</p>
        </div>
        <Button asChild variant="outline" className="h-10 px-4">
          <Link href="/learn">Back to courses</Link>
        </Button>
      </div>
    );
  }

  function complete() {
    setError(null);
    startTransition(async () => {
      const result = await completeCourseAction(slug);
      if (result && !result.ok) {
        setError(result.message);
        toast.error(result.message);
      }
    });
  }

  return (
    <div className="flex flex-col items-start gap-4 rounded-2xl border border-primary/20 bg-brand-soft/60 p-6 sm:flex-row sm:items-center">
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
        <Flag className="size-5" />
      </span>
      <div className="flex-1">
        <p className="font-medium">You&apos;ve reached the end of the course.</p>
        <p className="text-sm text-muted-foreground">Mark it complete to record it on your learning record.</p>
        {error && (
          <p role="alert" className="mt-2 text-sm font-medium text-destructive">
            {error}
          </p>
        )}
      </div>
      <Button size="lg" className="h-10 px-5" onClick={complete} disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : <CheckCircle2 />} Complete course
      </Button>
    </div>
  );
}
