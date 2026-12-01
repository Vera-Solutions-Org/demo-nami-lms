import Link from "next/link";
import { notFound } from "next/navigation";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getLearner, getSessionsForLearner } from "@/lib/data/learner";
import { checkRegistration, REGISTRATION_MESSAGE } from "@/lib/domain/registration";
import { PERSONA_EMAIL, formatDateTime } from "@/lib/personas";
import { registerForSessionAction } from "../actions";

export default async function SessionsPage() {
  const learner = await getLearner(PERSONA_EMAIL.learner);
  if (!learner) notFound();
  const sessions = await getSessionsForLearner(learner.id);
  const now = new Date();

  return (
    <div className="space-y-6">
      <Link href="/learner" className="text-sm text-muted-foreground hover:text-foreground">← My courses</Link>
      <h1 className="text-2xl font-semibold">Live workshops</h1>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Workshop</TableHead>
            <TableHead>When</TableHead>
            <TableHead>Where</TableHead>
            <TableHead>Seats</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {sessions.map((s) => {
            const check = checkRegistration({
              startsAt: s.startsAt,
              capacity: s.capacity,
              registeredCount: s.registeredCount,
              alreadyRegistered: s.isRegistered,
              now,
            });
            return (
              <TableRow key={s.sessionId} data-testid={`session-${s.sessionId}`}>
                <TableCell>
                  <div className="font-medium">{s.title}</div>
                  <div className="text-xs text-muted-foreground">{s.courseTitle} · with {s.facilitatorName}</div>
                </TableCell>
                <TableCell>{formatDateTime(s.startsAt)}</TableCell>
                <TableCell>{s.location}</TableCell>
                <TableCell>{s.registeredCount}/{s.capacity}</TableCell>
                <TableCell className="text-right">
                  {s.isRegistered ? (
                    <Badge variant="secondary">Registered</Badge>
                  ) : check.ok ? (
                    <form action={registerForSessionAction}>
                      <input type="hidden" name="sessionId" value={s.sessionId} />
                      <Button type="submit" size="sm">Register</Button>
                    </form>
                  ) : (
                    <span className="text-xs text-muted-foreground">{REGISTRATION_MESSAGE[check.reason]}</span>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
