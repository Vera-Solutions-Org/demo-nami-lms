"use client";

import { useState, useTransition } from "react";
import { ArrowLeft, Loader2, Send } from "lucide-react";
import { submitExamAction } from "@/app/learn/actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** An exam question as the learner sees it: no correct answer (R8). */
export type ReaderExamQuestion = { id: number; prompt: string; options: string[] };

type Props = { slug: string; questions: ReaderExamQuestion[]; onBack: () => void };

/**
 * The exam, shown as the final screen after the last page. Submit stays disabled until every question has an
 * answer, but that's only a hint: the server refuses a partial submit and does the scoring (R5).
 */
export function ExamStep({ slug, questions, onBack }: Props) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const allAnswered = questions.every((q) => answers[q.id] !== undefined);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      // On success the action redirects to the done page; only a refusal comes back.
      const result = await submitExamAction(
        slug,
        questions.map((q) => ({ questionId: q.id, answer: answers[q.id] })),
      );
      if (result && !result.ok) setError(result.message);
    });
  }

  return (
    <form
      onSubmit={submit}
      data-testid="exam-step"
      className="animate-in fade-in slide-in-from-bottom-1 space-y-6 rounded-2xl border bg-card px-6 py-8 shadow-sm duration-300 sm:px-10 sm:py-10"
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">Final step</p>
        <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">Exam</h2>
        <p className="mt-2 text-muted-foreground">
          Pick one answer for each question, then submit. You can take the exam once.
        </p>
      </div>

      {questions.map((q, i) => (
        <fieldset key={q.id} className="space-y-3">
          <legend className="font-medium">
            <span className="text-muted-foreground">{i + 1}.</span> {q.prompt}
          </legend>
          <div className="grid gap-2">
            {q.options.map((option, o) => {
              const checked = answers[q.id] === o;
              return (
                <label
                  key={o}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition-colors hover:bg-muted/60",
                    checked && "border-primary bg-brand-soft/60",
                  )}
                >
                  <input
                    type="radio"
                    name={`question-${q.id}`}
                    checked={checked}
                    onChange={() => setAnswers((a) => ({ ...a, [q.id]: o }))}
                    className="size-4 shrink-0 accent-primary"
                  />
                  {option}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}

      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button type="button" variant="outline" size="lg" className="h-10 px-4" onClick={onBack}>
          <ArrowLeft /> Back to the last page
        </Button>
        <Button type="submit" size="lg" className="h-10 px-5" disabled={!allAnswered || pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Send />} Submit answers
        </Button>
      </div>
    </form>
  );
}
