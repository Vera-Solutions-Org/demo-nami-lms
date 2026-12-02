"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Send } from "lucide-react";
import { submitExamAction } from "@/app/learn/actions";
import { Button } from "@/components/ui/button";

/** An exam question as the learner sees it: ids and text only, never which answer is correct (R8). */
export type ReaderQuestion = { id: number; text: string; options: { id: number; text: string }[] };

/**
 * The exam at the end of a course (AC-5). One answer per question; Submit is enabled once every
 * question has one (Q6 A). The server scores it and re-checks everything (R5).
 */
export function ExamStep({ slug, exam, onBack }: { slug: string; exam: ReaderQuestion[]; onBack: () => void }) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const allAnswered = exam.every((q) => answers[q.id] !== undefined);

  function submit() {
    setError(null);
    startTransition(async () => {
      const result = await submitExamAction(
        slug,
        exam.map((q) => ({ questionId: q.id, optionId: answers[q.id] })),
      );
      if (result && !result.ok) {
        setError(result.message);
        toast.error(result.message);
      }
    });
  }

  return (
    <div className="min-w-0 space-y-5">
      <article className="animate-in fade-in slide-in-from-bottom-1 rounded-2xl border bg-card px-6 py-8 shadow-sm duration-300 sm:px-10 sm:py-10">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">Exam</p>
        <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">Check what you&apos;ve learned</h2>
        <p className="mt-2 text-sm text-muted-foreground">Pick one answer for each question. You can submit only once.</p>

        <div className="mt-8 space-y-8">
          {exam.map((q, qi) => (
            <fieldset key={q.id} className="space-y-3">
              <legend className="font-medium">
                {qi + 1}. {q.text}
              </legend>
              {q.options.map((o) => (
                <label
                  key={o.id}
                  className="flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-brand-soft"
                >
                  <input
                    type="radio"
                    name={`question-${q.id}`}
                    className="size-4 accent-primary"
                    checked={answers[q.id] === o.id}
                    onChange={() => setAnswers((a) => ({ ...a, [q.id]: o.id }))}
                    disabled={pending}
                  />
                  {o.text}
                </label>
              ))}
            </fieldset>
          ))}
        </div>

        {error && (
          <p role="alert" className="mt-6 text-sm font-medium text-destructive">
            {error}
          </p>
        )}
      </article>

      <div className="flex items-center justify-between gap-3">
        <Button variant="outline" size="lg" className="h-10 px-4" onClick={onBack} disabled={pending}>
          <ArrowLeft /> Previous
        </Button>
        <Button size="lg" className="h-10 px-5" onClick={submit} disabled={!allAnswered || pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Send />} Submit
        </Button>
      </div>
    </div>
  );
}
