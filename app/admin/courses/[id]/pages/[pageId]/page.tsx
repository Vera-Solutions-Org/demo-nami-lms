import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/back-link";
import { PageForm } from "@/components/admin/page-form";
import { getCourseForAdmin, getPageForAdmin } from "@/lib/data/courses";
import { requirePersona } from "@/lib/session";

export const metadata: Metadata = { title: "Edit page" };

export default async function EditPagePage({ params }: PageProps<"/admin/courses/[id]/pages/[pageId]">) {
  await requirePersona("admin");
  const p = await params;
  const id = Number(p.id);
  const pageId = Number(p.pageId);
  if (![id, pageId].every((n) => Number.isInteger(n) && n > 0)) notFound();
  const [data, page] = await Promise.all([getCourseForAdmin(id), getPageForAdmin(id, pageId)]);
  if (!data || !page) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <BackLink href={`/admin/courses/${id}`}>{data.course.title}</BackLink>
      <div>
        <p className="text-sm font-medium text-primary">
          Page {page.position} of {data.pages.length}
        </p>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">Edit page</h1>
      </div>
      <PageForm courseId={id} pageId={page.id} initial={{ header: page.header, bodyHtml: page.bodyHtml }} />
    </div>
  );
}
