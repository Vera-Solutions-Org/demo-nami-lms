import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2 } from "lucide-react";
import { CourseCover } from "@/components/app/course-cover";
import { listLiveCourses, type CatalogueCourse } from "@/lib/data/learning";
import { formatDate, plural } from "@/lib/format";
import { requirePersona } from "@/lib/session";

export const metadata: Metadata = { title: "My courses" };

export default async function LearnerHome() {
  const learner = await requirePersona("learner");
  const courses = await listLiveCourses(learner.id);
  const done = courses.filter((c) => c.completedAt).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-primary">Hi {learner.name.split(" ")[0]} 👋</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">Your courses</h1>
          <p className="mt-2 text-muted-foreground">Read each course one page at a time. Finish it in one sitting: progress isn&apos;t saved.</p>
        </div>
        {courses.length > 0 && (
          <div className="rounded-2xl border bg-card px-5 py-3 text-sm shadow-xs">
            <span className="font-semibold">{done}</span> of {courses.length} completed
            <div className="mt-2 h-1.5 w-40 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-success" style={{ width: `${(done / courses.length) * 100}%` }} />
            </div>
          </div>
        )}
      </div>

      {courses.length === 0 ? (
        <div className="grid place-items-center rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
          <BookOpen className="size-10 text-muted-foreground" />
          <p className="mt-3 font-medium">No courses yet</p>
          <p className="text-sm text-muted-foreground">When an admin sets a course Live, it shows up here.</p>
        </div>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <li key={course.id}>
              <CourseCard course={course} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CourseCard({ course }: { course: CatalogueCourse }) {
  return (
    <Link
      href={`/learn/courses/${course.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
      data-testid="course-card"
    >
      <CourseCover id={course.id} className="flex h-36 items-end p-5" />
      <div className="flex flex-1 flex-col p-5">
        <h2 className="font-serif text-xl font-semibold leading-snug tracking-tight">{course.title}</h2>
        <p className="mt-2 flex-1 text-sm text-muted-foreground">{course.summary}</p>
        <div className="mt-5 flex items-center justify-between text-sm">
          <span className="text-muted-foreground">{plural(course.pageCount, "page")}</span>
          {course.completedAt ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-success">
              <CheckCircle2 className="size-4" /> Completed {formatDate(course.completedAt)}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 font-medium text-primary">
              Start course <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
