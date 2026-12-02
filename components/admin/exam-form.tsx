"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { saveExamAction } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const MAX_QUESTIONS = 5;
const LETTERS = ["A", "B", "C", "D"] as const;

type Question = { prompt: string; options: [string, string, string, string]; correctOption: number };

const blankQuestion = (): Question => ({ prompt: "", options: ["", "", "", ""], correctOption: 0 });

type Props = { courseId: number; initial: Question[] };

/** Write or change a course's whole exam: one to five questions, four options each, one marked correct. */
export function ExamForm({ courseId, initial }: Props) {
  const [questions, setQuestions] = useState<Question[]>(initial.length > 0 ? initial : [blankQuestion()]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function update(index: number, change: (q: Question) => Question) {
    setQuestions((qs) => qs.map((q, i) => (i === index ? change(q) : q)));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      // On success the action redirects to the course page; only a refusal comes back.
      const result = await saveExamAction(courseId, questions);
      if (!result.ok) setError(result.message);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      {questions.map((q, i) => {
        const n = i + 1;
        return (
          <fieldset key={i} className="space-y-4 rounded-2xl border bg-card p-5 shadow-xs">
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor={`q${n}`} className="text-base font-semibold">
                Question {n}
              </Label>
              {questions.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2 text-muted-foreground"
                  aria-label={`Remove question ${n}`}
                  onClick={() => setQuestions((qs) => qs.filter((_, j) => j !== i))}
                >
                  <Trash2 /> Remove
                </Button>
              )}
            </div>
            <Textarea
              id={`q${n}`}
              value={q.prompt}
              onChange={(e) => update(i, (old) => ({ ...old, prompt: e.target.value }))}
              placeholder="e.g. Who do you call first if a volunteer is hurt?"
              maxLength={300}
            />
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Four options. Mark the one correct answer.</p>
              {LETTERS.map((letter, o) => (
                <div key={letter} className="flex items-center gap-3">
                  <input
                    type="radio"
                    name={`q${n}-correct`}
                    checked={q.correctOption === o}
                    onChange={() => update(i, (old) => ({ ...old, correctOption: o }))}
                    aria-label={`Question ${n}: option ${letter} is correct`}
                    className="size-4 shrink-0 accent-primary"
                  />
                  <Label htmlFor={`q${n}-o${o}`} className="w-4 shrink-0 text-muted-foreground">
                    {letter}
                  </Label>
                  <Input
                    id={`q${n}-o${o}`}
                    aria-label={`Question ${n}, option ${letter}`}
                    value={q.options[o]}
                    onChange={(e) =>
                      update(i, (old) => {
                        const options = [...old.options] as Question["options"];
                        options[o] = e.target.value;
                        return { ...old, options };
                      })
                    }
                    maxLength={200}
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
