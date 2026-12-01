import Link from "next/link";
import { notFound } from "next/navigation";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getFacilitator, getFacilitatorSessions } from "@/lib/data/facilitator";
import { PERSONA_EMAIL, formatDateTime } from "@/lib/personas";

export default async function FacilitatorHome() {
  const facilitator = await getFacilitator(PERSONA_EMAIL.facilitator);
  if (!facilitator) notFound();
  const sessions = await getFacilitatorSessions(facilitator.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Hi {facilitator.fullName.split(" ")[0]}</h1>
        <p className="text-muted-foreground">Your workshops (last 30 days and upcoming)</p>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Workshop</TableHead>
            <TableHead>When</TableHead>
            <TableHead>Where</TableHead>
            <TableHead>Registered</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {sessions.map((s) => (
            <TableRow key={s.sessionId} data-testid={`facilitator-session-${s.sessionId}`}>
              <TableCell>
                <div className="font-medium">{s.title}</div>
                <div className="text-xs text-muted-foreground">{s.courseTitle}</div>
              </TableCell>
              <TableCell>{formatDateTime(s.startsAt)}</TableCell>
              <TableCell>{s.location}</TableCell>
              <TableCell>{s.registeredCount}/{s.capacity}</TableCell>
              <TableCell className="text-right">
                <Link href={`/facilitator/sessions/${s.sessionId}`} className="text-xs text-muted-foreground underline underline-offset-4">
                  details
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
