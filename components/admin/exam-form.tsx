"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { saveExamAction } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MAX_QUESTIONS, MAX_TEXT_LENGTH, OPTIONS_PER_QUESTION } from "@/lib/domain/exam";

type Question = { text: string; options: string[]; correct: number | null };
type Props = { courseId: number; initial: { text: string; options: { text: string; correct: boolean }[] }[] };

const blankQuestion = (): Question => ({ text: "", options: Array(OPTIONS_PER_QUESTION).fill(""), correct: null });

/** Write a course's whole exam: one to five questions, four answers each, one marked correct. Saved all at once. */
export function ExamForm({ courseId, initial }: Props) {
  const [questions, setQuestions] = useState<Question[]>(() =>
    initial.length > 0
      ? initial.map((q) => ({
          text: q.text,
          options: q.options.map((o) => o.text),
          correct: q.options.findIndex((o) => o.correct),
        }))
      : [blankQuestion()],
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function update(qi: number, change: Partial<Question>) {
    setQuestions((qs) => qs.map((q, i) => (i === qi ? { ...q, ...change } : q)));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const input = {
        questions: questions.map((q) => ({
          text: q.text,
          options: q.options.map((text, oi) => ({ text, correct: oi === q.correct })),
        })),
      };
      const result = await saveExamAction(courseId, input);
      if (!result.ok) setError(result.message);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      {questions.map((q, qi) => {
        const n = qi + 1;
        return (
          <fieldset key={qi} className="space-y-4 rounded-2xl border bg-card p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor={`q${n}`} className="text-base font-semibold">
                Question {n}
              </Label>
              {questions.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`Remove question ${n}`}
                  onClick={() => setQuestions((qs) => qs.filter((_, i) => i !== qi))}
                >
                  <Trash2 />
                </Button>
              )}
            </div>
            <Input id={`q${n}`} value={q.text} onChange={(e) => update(qi, { text: e.target.value })} maxLength={MAX_TEXT_LENGTH} />
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Answers: pick the correct one.</p>
              {q.options.map((option, oi) => (
                <div key={oi} className="flex items-center gap-3">
                  <input
                    type="radio"
                    name={`q${n}-correct`}
                    className="size-4 accent-primary"
                    aria-label={`Question ${n}: answer ${oi + 1} is correct`}
                    checked={q.correct === oi}
                    onChange={() => update(qi, { correct: oi })}
                  />
                  <Input
                    aria-label={`Question ${n}, answer ${oi + 1}`}
                    placeholder={`Answer ${oi + 1}`}
                    value={option}
                    onChange={(e) => update(qi, { options: q.options.map((o, i) => (i === oi ? e.target.value : o)) })}
                    maxLength={MAX_TEXT_LENGTH}
                  />
                </div>
              ))}
            </div>
          </fieldset>
        );
      })}
      {questions.length < MAX_QUESTIONS && (
        <Button type="button" variant="outline" onClick={() => setQuestions((qs) => [...qs, blankQuestion()])}>
          <Plus /> Add question
        </Button>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <div>
        <Button type="submit" size="lg" className="h-10 px-5" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />}
          Save exam
        </Button>
      </div>
    </form>
  );
}
