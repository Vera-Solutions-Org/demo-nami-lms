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
  // Only the text and which answer is correct: the admin may see both (R8).
  const initial = exam.map((q) => ({ text: q.text, options: q.options.map((o) => ({ text: o.text, correct: o.correct })) }));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <BackLink href={`/admin/courses/${id}`}>{data.course.title}</BackLink>
      <div>
        <p className="text-sm font-medium text-primary">One to five questions, four answers each</p>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">Exam</h1>
      </div>
      {/* Keyed on the course's last change, so a saved exam resets the form's kept state (Activity keeps it across visits). */}
      <ExamForm key={data.course.updatedAt.toISOString()} courseId={id} initial={initial} />
    </div>
  );
}
