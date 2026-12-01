import { notFound } from "next/navigation";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { getCoordinator, getCourseSummaries, getPendingCompletions } from "@/lib/data/coordinator";
import { PERSONA_EMAIL, formatDate } from "@/lib/personas";
import { recordCompletionAction } from "./actions";

export default async function CoordinatorHome() {
  const coordinator = await getCoordinator(PERSONA_EMAIL.coordinator);
  if (!coordinator) notFound();
  const [summaries, pending] = await Promise.all([getCourseSummaries(), getPendingCompletions()]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Hi {coordinator.fullName.split(" ")[0]}</h1>
        <p className="text-muted-foreground">Completions by course</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {summaries.map((s) => (
          <Card key={s.courseId} data-testid={`summary-${s.courseId}`}>
            <CardHeader>
              <CardTitle>{s.title}</CardTitle>
              <CardDescription>
                {s.enrolled} enrolled · {s.finishedModules} finished the modules · <span className="font-medium text-foreground">{s.completed} completed</span>
              </CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold">Record completions</h2>
          <p className="text-sm text-muted-foreground">
            Learners who finished the modules and were registered for a past workshop. Check the facilitator&apos;s
            attendance email before recording.
          </p>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Learner</TableHead>
              <TableHead>Course</TableHead>
              <TableHead>Workshop date</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {pending.map((p) => (
              <TableRow key={p.enrollmentId} data-testid={`pending-${p.enrollmentId}`}>
                <TableCell className="font-medium">{p.learnerName}</TableCell>
                <TableCell>{p.courseTitle}</TableCell>
                <TableCell>{p.sessionStartsAt ? formatDate(p.sessionStartsAt) : "—"}</TableCell>
                <TableCell className="text-right">
                  <form action={recordCompletionAction}>
                    <input type="hidden" name="enrollmentId" value={p.enrollmentId} />
                    <Button type="submit" size="sm" variant="outline">Mark completed</Button>
                  </form>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>
    </div>
  );
}
