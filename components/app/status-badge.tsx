import { Badge } from "@/components/ui/badge";
import type { CourseStatus } from "@/lib/domain/course";
import { cn } from "@/lib/utils";

export function StatusBadge({ status, className }: { status: CourseStatus; className?: string }) {
  return status === "live" ? (
    <Badge className={cn("bg-success/12 text-success gap-1.5", className)}>
      <span className="size-1.5 rounded-full bg-success" /> Live
    </Badge>
  ) : (
    <Badge variant="outline" className={cn("text-muted-foreground gap-1.5", className)}>
      <span className="size-1.5 rounded-full bg-muted-foreground/60" /> Draft
    </Badge>
  );
}
