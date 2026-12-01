import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { StatusBadge } from "@/components/app/status-badge";
import { getCourseForLearner, getLearner } from "@/lib/data/learner";
import { courseStatus } from "@/lib/domain/course-status";
import { nextModulePosition, progressPercent } from "@/lib/domain/progress";
import { PERSONA_EMAIL } from "@/lib/personas";
import { completeModuleAction } from "../../actions";

export default async function CoursePage({ params }: PageProps<"/learner/courses/[slug]">) {
  const { slug } = await params;
  const learner = await getLearner(PERSONA_EMAIL.learner);
  if (!learner) notFound();
  const course = await getCourseForLearner(learner.id, slug);
  if (!course) notFound();

  const status = courseStatus(course);
  const next = nextModulePosition(
    course.modules.filter((m) => m.completedAt).map((m) => m.position),
    course.moduleCount,
  );

  return (
    <div className="space-y-6">
      <Link href="/learner" className="text-sm text-muted-foreground hover:text-foreground">← My courses</Link>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{course.title}</h1>
          <p className="text-muted-foreground">{course.description}</p>
        </div>
        <StatusBadge status={status} />
      </div>
      <Progress value={progressPercent(course.modulesCompleted, course.moduleCount)} />

      <div className="space-y-3">
        {course.modules.map((m) => (
          <Card key={m.moduleId} size="sm" data-testid={`module-${m.position}`}>
            <CardHeader>
              <CardTitle>
                Module {m.position}: {m.title}
              </CardTitle>
              <CardDescription>{m.minutes} min{m.completedAt ? " · done" : ""}</CardDescription>
            </CardHeader>
            {!m.completedAt && m.position === next && (
              <CardContent>
                <form action={completeModuleAction}>
                  <input type="hidden" name="slug" value={course.slug} />
                  <input type="hidden" name="position" value={m.position} />
                  <Button type="submit" size="sm">Mark module complete</Button>
                </form>
              </CardContent>
            )}
          </Card>
        ))}
      </div>

      {status === "awaiting_live_session" && (
        <Card>
          <CardHeader>
            <CardTitle>Next: the live workshop</CardTitle>
            <CardDescription>
              You&apos;ve finished the online modules. Attend a live workshop to complete the course.{" "}
              <Link href="/learner/sessions" className="underline underline-offset-4">See workshops</Link>
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}
