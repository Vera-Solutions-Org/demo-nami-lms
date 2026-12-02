"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { addPageAction, updatePageAction } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RichTextEditor } from "./rich-text-editor";

type Props = { courseId: number; pageId?: number; initial?: { header: string; bodyHtml: string } };

/** Add a page (no pageId) or edit one: a header and a rich-text body. */
export function PageForm({ courseId, pageId, initial }: Props) {
  const [header, setHeader] = useState(initial?.header ?? "");
  const [bodyHtml, setBodyHtml] = useState(initial?.bodyHtml ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const input = { header, bodyHtml };
      const result = pageId ? await updatePageAction(courseId, pageId, input) : await addPageAction(courseId, input);
      if (!result.ok) setError(result.message);
      else {
        setError(null);
        if (result.message) toast.success(result.message);
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="header">Page header</Label>
        <Input
          id="header"
          value={header}
          onChange={(e) => setHeader(e.target.value)}
          placeholder="e.g. Lifting and carrying"
          className="h-12 font-serif text-xl font-semibold md:text-xl"
          maxLength={120}
        />
      </div>
      <div className="space-y-2">
        <Label>Body</Label>
        <RichTextEditor value={bodyHtml} onChange={setBodyHtml} />
      </div>
      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="h-10 px-5" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />}
        {pageId ? "Save page" : "Add page"}
      </Button>
    </form>
  );
}
