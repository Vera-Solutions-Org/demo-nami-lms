import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/back-link";
import { PageForm } from "@/components/admin/page-form";
import { getCourseForAdmin } from "@/lib/data/courses";
import { requirePersona } from "@/lib/session";

export const metadata: Metadata = { title: "New page" };

export default async function NewPagePage({ params }: PageProps<"/admin/courses/[id]/pages/new">) {
  await requirePersona("admin");
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const data = await getCourseForAdmin(id);
  if (!data) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <BackLink href={`/admin/courses/${id}`}>{data.course.title}</BackLink>
      <div>
        <p className="text-sm font-medium text-primary">Page {data.pages.length + 1}</p>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">New page</h1>
      </div>
      <PageForm courseId={id} />
    </div>
  );
}
