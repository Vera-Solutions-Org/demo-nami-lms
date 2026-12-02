"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { createCourseAction, updateCourseAction } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Props = { courseId?: number; initial?: { title: string; summary: string } };

/** Create a course (no courseId) or edit its title and summary. */
export function CourseForm({ courseId, initial }: Props) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [summary, setSummary] = useState(initial?.summary ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const result = courseId
        ? await updateCourseAction(courseId, { title, summary })
        : await createCourseAction({ title, summary });
      if (!result.ok) setError(result.message);
      else {
        setError(null);
        if (result.message) toast.success(result.message);
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Volunteer Safety Essentials" className="h-10" maxLength={120} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="summary">Summary</Label>
        <Textarea id="summary" value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="One or two sentences learners see on the course card." rows={3} maxLength={300} />
      </div>
      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="h-10 px-5" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />}
        {courseId ? "Save details" : "Create course"}
      </Button>
    </form>
  );
}
