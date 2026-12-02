"use client";

import Link from "next/link";
import { useTransition } from "react";
import { toast } from "sonner";
import { CheckCircle2, Flag, Loader2 } from "lucide-react";
import { completeCourseAction } from "@/app/learn/actions";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";

/**
 * What the learner sees at the end of the last page of a course without an exam (a Complete button), and of any
 * course once completed: the completion date and, if they took the exam, their score instead of a retake (AC-8).
 * `scorePercent` is the whole percent, already computed from the stored counts on the server.
 */
export function FinishStep({
  slug,
  completedAt,
  scorePercent,
}: {
  slug: string;
  completedAt: string | null;
  scorePercent: number | null;
}) {
  const [pending, startTransition] = useTransition();

  if (completedAt) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-2xl border border-success/30 bg-success/5 p-6 sm:flex-row sm:items-center">
        <CheckCircle2 className="size-8 shrink-0 text-success" />
        <div className="flex-1">
          <p className="font-medium">You completed this course on {formatDate(new Date(completedAt))}.</p>
          {scorePercent !== null && (
            <p data-testid="exam-score" className="font-serif text-lg font-semibold">
              Your score: {scorePercent}%
            </p>
          )}
          <p className="text-sm text-muted-foreground">You can read it again any time.</p>
        </div>
        <Button asChild variant="outline" className="h-10 px-4">
          <Link href="/learn">Back to courses</Link>
        </Button>
      </div>
    );
  }

  function complete() {
    startTransition(async () => {
      const result = await completeCourseAction(slug);
      if (result && !result.ok) toast.error(result.message);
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
      </div>
      <Button size="lg" className="h-10 px-5" onClick={complete} disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : <CheckCircle2 />} Complete course
      </Button>
    </div>
  );
}
