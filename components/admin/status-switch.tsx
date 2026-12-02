"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { setStatusAction } from "@/app/admin/actions";
import { Switch } from "@/components/ui/switch";
import type { CourseStatus } from "@/lib/domain/course";

/** Draft ⇄ Live. The server checks the rules (e.g. a course needs a page before it can go Live). */
export function StatusSwitch({ courseId, status }: { courseId: number; status: CourseStatus }) {
  const [pending, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(status);

  function toggle(live: boolean) {
    startTransition(async () => {
      setShown(live ? "live" : "draft");
      const result = await setStatusAction(courseId, live ? "live" : "draft");
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    });
  }

  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-xl border bg-card px-4 py-2.5 shadow-xs">
      <span className="text-sm">
        <span className="block font-medium">{shown === "live" ? "Live" : "Draft"}</span>
        <span className="block text-xs text-muted-foreground">{shown === "live" ? "Visible to learners" : "Hidden from learners"}</span>
      </span>
      <Switch checked={shown === "live"} onCheckedChange={toggle} disabled={pending} aria-label="Live" />
    </label>
  );
}
