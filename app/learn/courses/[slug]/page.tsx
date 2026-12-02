import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CourseReader } from "@/components/app/course-reader";
import { getLiveCourse } from "@/lib/data/learning";
import { sanitizeRichText } from "@/lib/domain/rich-text";
import { requirePersona } from "@/lib/session";

export const metadata: Metadata = { title: "Course" };

// All pages load at once; the reader steps through them in the browser. Nothing about where the
// learner is gets saved, so leaving or refreshing starts again at page 1.
export default async function CoursePage({ params }: PageProps<"/learn/courses/[slug]">) {
  const learner = await requirePersona("learner");
  const { slug } = await params;
  const course = await getLiveCourse(slug, learner.id);
  if (!course) notFound();

  return (
    <CourseReader
      course={{
        id: course.id,
        slug: course.slug,
        title: course.title,
        completedAt: course.completedAt?.toISOString() ?? null,
        pages: course.pages.map((p) => ({ header: p.header, bodyHtml: sanitizeRichText(p.bodyHtml) })),
        // Ids and text only: nothing that says which answer is correct reaches the browser (R8).
        exam: course.exam.map((q) => ({
          id: q.id,
          text: q.text,
          options: q.options.map((o) => ({ id: o.id, text: o.text })),
        })),
      }}
    />
  );
}
