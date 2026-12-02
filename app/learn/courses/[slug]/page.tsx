import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CourseReader } from "@/components/app/course-reader";
import { getLiveCourse } from "@/lib/data/learning";
import { scorePercent } from "@/lib/domain/exam";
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
        scorePercent:
          course.examCorrect !== null && course.examTotal !== null ? scorePercent(course.examCorrect, course.examTotal) : null,
        pages: course.pages.map((p) => ({ header: p.header, bodyHtml: sanitizeRichText(p.bodyHtml) })),
        // Only what the learner may see: the read already leaves out the correct option (R8).
        exam: course.exam.map((q) => ({ id: q.id, prompt: q.prompt, options: q.options })),
      }}
    />
  );
}
