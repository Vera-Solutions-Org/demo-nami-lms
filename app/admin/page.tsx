import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, CheckCircle2, ChevronRight, FilePen, Plus, Radio } from "lucide-react";
import { CourseCover } from "@/components/app/course-cover";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { listCoursesForAdmin } from "@/lib/data/courses";
import { formatDate, plural } from "@/lib/format";
import { requirePersona } from "@/lib/session";

export const metadata: Metadata = { title: "Courses" };

export default async function AdminHome() {
  await requirePersona("admin");
  const courses = await listCoursesForAdmin();
  const live = courses.filter((c) => c.status === "live").length;
  const completions = courses.reduce((sum, c) => sum + c.completionCount, 0);

  const stats = [
    { label: "Courses", value: courses.length, icon: BookOpen, tone: "bg-brand-soft text-accent-foreground" },
    { label: "Live", value: live, icon: Radio, tone: "bg-success/12 text-success" },
    { label: "Drafts", value: courses.length - live, icon: FilePen, tone: "bg-amber-100 text-amber-700" },
    { label: "Completions", value: completions, icon: CheckCircle2, tone: "bg-sky-100 text-sky-700" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-primary">Admin</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">Courses</h1>
          <p className="mt-2 text-muted-foreground">Write courses page by page. Learners only see a course once it&apos;s Live.</p>
        </div>
        <Button asChild size="lg" className="h-10 px-4">
          <Link href="/admin/courses/new">
            <Plus /> New course
          </Link>
        </Button>
      </div>

      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="flex items-center gap-4 rounded-2xl border bg-card p-5 shadow-xs">
            <span className={`grid size-11 place-items-center rounded-xl ${s.tone}`}>
              <s.icon className="size-5" />
            </span>
            <div>
              <dt className="text-sm text-muted-foreground">{s.label}</dt>
              <dd className="text-2xl font-semibold tabular-nums">{s.value}</dd>
            </div>
          </div>
        ))}
      </dl>

      <div className="overflow-hidden rounded-2xl border bg-card shadow-xs">
        <div className="hidden grid-cols-[1fr_7rem_6rem_7rem_8rem_2rem] gap-4 border-b bg-muted/50 px-5 py-3 text-xs font-medium uppercase tracking-wider text-muted-foreground md:grid">
          <span>Course</span>
          <span>Status</span>
          <span>Pages</span>
          <span>Completions</span>
          <span>Updated</span>
          <span />
        </div>
        <ul className="divide-y">
          {courses.map((c) => (
            <li key={c.id}>
              <Link
                href={`/admin/courses/${c.id}`}
                className="grid grid-cols-[1fr_auto] items-center gap-4 px-5 py-4 transition hover:bg-muted/40 md:grid-cols-[1fr_7rem_6rem_7rem_8rem_2rem]"
                data-testid="admin-course-row"
              >
                <span className="flex min-w-0 items-center gap-4">
                  <CourseCover id={c.id} size="sm" className="grid size-11 shrink-0 place-items-center rounded-xl" />
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{c.title}</span>
                    <span className="block truncate text-sm text-muted-foreground">{c.summary || "No summary yet"}</span>
                  </span>
                </span>
                <span className="md:hidden">
                  <StatusBadge status={c.status} />
                </span>
                <span className="hidden md:block">
                  <StatusBadge status={c.status} />
                </span>
                <span className="hidden text-sm tabular-nums md:block">{plural(c.pageCount, "page")}</span>
                <span className="hidden text-sm tabular-nums md:block">{c.completionCount}</span>
                <span className="hidden text-sm text-muted-foreground md:block">{formatDate(c.updatedAt)}</span>
                <ChevronRight className="hidden size-4 text-muted-foreground md:block" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
