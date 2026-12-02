import type { Metadata } from "next";
import { BackLink } from "@/components/admin/back-link";
import { CourseForm } from "@/components/admin/course-form";
import { requirePersona } from "@/lib/session";

export const metadata: Metadata = { title: "New course" };

export default async function NewCoursePage() {
  await requirePersona("admin");
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <BackLink href="/admin">All courses</BackLink>
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">New course</h1>
        <p className="mt-2 text-muted-foreground">It starts as a Draft. Add pages, then set it Live when it&apos;s ready.</p>
      </div>
      <div className="rounded-2xl border bg-card p-6 shadow-xs sm:p-8">
        <CourseForm />
      </div>
    </div>
  );
}
