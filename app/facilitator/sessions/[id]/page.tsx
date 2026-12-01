import Link from "next/link";
import { notFound } from "next/navigation";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getFacilitator, getSessionRoster } from "@/lib/data/facilitator";
import { PERSONA_EMAIL, formatDate, formatDateTime } from "@/lib/personas";

// Read-only roster. Today facilitators take attendance on paper and email it to the coordinator.
export default async function SessionRosterPage({ params }: PageProps<"/facilitator/sessions/[id]">) {
  const { id } = await params;
  const sessionId = Number(id);
  if (!Number.isInteger(sessionId)) notFound();

  const facilitator = await getFacilitator(PERSONA_EMAIL.facilitator);
  if (!facilitator) notFound();
  const data = await getSessionRoster(sessionId, facilitator.id);
  if (!data) notFound();
  const { session, roster } = data;

  return (
    <div className="space-y-6">
      <Link href="/facilitator" className="text-sm text-muted-foreground hover:text-foreground">← My workshops</Link>
      <div>
        <h1 className="text-2xl font-semibold">{session.title}</h1>
        <p className="text-muted-foreground">
          {session.courseTitle} · {formatDateTime(session.startsAt)} · {session.location}
        </p>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Learner</TableHead>
            <TableHead>Modules done</TableHead>
            <TableHead>Registered on</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {roster.map((r) => (
            <TableRow key={r.learnerId} data-testid={`roster-${r.learnerId}`}>
              <TableCell className="font-medium">{r.fullName}</TableCell>
              <TableCell>{r.modulesCompleted}/{r.moduleCount}</TableCell>
              <TableCell>{formatDate(r.registeredAt)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
