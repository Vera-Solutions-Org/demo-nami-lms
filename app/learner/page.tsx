import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { buttonVariants } from "@/components/ui/button";
import { StatusBadge } from "@/components/app/status-badge";
import { getLearner, getLearnerCourses, getSessionsForLearner } from "@/lib/data/learner";
import { courseStatus } from "@/lib/domain/course-status";
import { progressPercent } from "@/lib/domain/progress";
import { PERSONA_EMAIL, formatDateTime } from "@/lib/personas";

export default async function LearnerDashboard() {
  const learner = await getLearner(PERSONA_EMAIL.learner);
  if (!learner) notFound();
  const [courses, sessions] = await Promise.all([getLearnerCourses(learner.id), getSessionsForLearner(learner.id)]);
  const mySessions = sessions.filter((s) => s.isRegistered);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Hi {learner.fullName.split(" ")[0]}</h1>
        <p className="text-muted-foreground">Your courses</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {courses.map((c) => {
          const status = courseStatus(c);
          return (
            <Card key={c.enrollmentId} data-testid={`course-${c.slug}`}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <CardTitle>{c.title}</CardTitle>
                  <StatusBadge status={status} />
                </div>
                <CardDescription>
                  {c.modulesCompleted} of {c.moduleCount} modules done
                  {c.requiresLiveSession ? " · includes a live workshop" : ""}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Progress value={progressPercent(c.modulesCompleted, c.moduleCount)} />
                <Link href={`/learner/courses/${c.slug}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                  Open course
                </Link>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>My live workshops</CardTitle>
          <CardDescription>
            <Link href="/learner/sessions" className="underline underline-offset-4">Find a workshop</Link>
          </CardDescription>
        </CardHeader>
        <CardContent>
          {mySessions.length === 0 ? (
            <p className="text-sm text-muted-foreground">You haven&apos;t registered for a workshop yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {mySessions.map((s) => (
                <li key={s.sessionId}>
                  <span className="font-medium">{s.title}</span> · {formatDateTime(s.startsAt)} · {s.location} · with {s.facilitatorName}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
