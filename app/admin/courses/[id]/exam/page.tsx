import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/back-link";
import { ExamForm } from "@/components/admin/exam-form";
import { getCourseForAdmin, getExamForAdmin } from "@/lib/data/courses";
import { requirePersona } from "@/lib/session";

export const metadata: Metadata = { title: "Exam" };

export default async function ExamPage({ params }: PageProps<"/admin/courses/[id]/exam">) {
  await requirePersona("admin");
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const data = await getCourseForAdmin(id);
  if (!data) notFound();
  const exam = await getExamForAdmin(id);
  // Admin-only screen, so the correct options may reach the browser here (R8).
  const initial = exam.map((q) => ({
    prompt: q.prompt,
    options: q.options as [string, string, string, string],
    correctOption: q.correctOption,
  }));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <BackLink href={`/admin/courses/${id}`}>{data.course.title}</BackLink>
      <div>
        <p className="text-sm font-medium text-primary">After the last page</p>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">Exam</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          One to five questions. Saving replaces the whole exam. A Live course always keeps an exam once it has one.
        </p>
      </div>
      <ExamForm courseId={id} initial={initial} />
    </div>
  );
}
