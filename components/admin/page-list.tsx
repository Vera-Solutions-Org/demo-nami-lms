"use client";

import Link from "next/link";
import { useTransition } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { deletePageAction, movePageAction } from "@/app/admin/actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

type Page = { id: number; position: number; header: string };

export function PageList({ courseId, pages }: { courseId: number; pages: Page[] }) {
  const [pending, startTransition] = useTransition();

  function move(pageId: number, direction: "up" | "down") {
    startTransition(async () => {
      const result = await movePageAction(courseId, pageId, direction);
      if (!result.ok) toast.error(result.message);
    });
  }

  function remove(pageId: number) {
    startTransition(async () => {
      const result = await deletePageAction(courseId, pageId);
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    });
  }

  if (pages.length === 0) {
    return (
      <div className="grid place-items-center rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
        <FileText className="size-9 text-muted-foreground" />
        <p className="mt-3 font-medium">No pages yet</p>
        <p className="text-sm text-muted-foreground">Add the first page. A course needs at least one page to go Live.</p>
        <Button asChild className="mt-5 h-9 px-4">
          <Link href={`/admin/courses/${courseId}/pages/new`}>
            <Plus /> Add a page
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <ol className="space-y-2" aria-busy={pending} data-testid="page-list">
      {pages.map((page, i) => (
        <li key={page.id} className="group flex items-center gap-3 rounded-xl border bg-card p-3 pl-4 shadow-xs transition hover:border-primary/30">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-sm font-semibold text-accent-foreground">{i + 1}</span>
          <Link href={`/admin/courses/${courseId}/pages/${page.id}`} className="min-w-0 flex-1 truncate font-medium hover:text-primary">
            {page.header}
          </Link>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon-sm" aria-label={`Move "${page.header}" up`} disabled={pending || i === 0} onClick={() => move(page.id, "up")}>
              <ArrowUp />
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label={`Move "${page.header}" down`} disabled={pending || i === pages.length - 1} onClick={() => move(page.id, "down")}>
              <ArrowDown />
            </Button>
            <Button asChild variant="ghost" size="icon-sm" aria-label={`Edit "${page.header}"`}>
              <Link href={`/admin/courses/${courseId}/pages/${page.id}`}>
                <Pencil />
              </Link>
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-destructive" aria-label={`Delete "${page.header}"`} disabled={pending}>
                  <Trash2 />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete “{page.header}”?</AlertDialogTitle>
                  <AlertDialogDescription>The page and its content are removed. The other pages are renumbered. This can&apos;t be undone.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction variant="destructive" onClick={() => remove(page.id)}>
                    Delete page
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </li>
      ))}
    </ol>
  );
}
