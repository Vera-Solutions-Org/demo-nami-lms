import { Badge } from "@/components/ui/badge";
import { STATUS_LABEL, type CourseStatus } from "@/lib/domain/course-status";

const VARIANT: Record<CourseStatus, "default" | "secondary" | "outline"> = {
  not_started: "outline",
  in_progress: "secondary",
  awaiting_live_session: "secondary",
  completed: "default",
};

export function StatusBadge({ status }: { status: CourseStatus }) {
  return <Badge variant={VARIANT[status]}>{STATUS_LABEL[status]}</Badge>;
}
