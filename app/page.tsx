import { ArrowRight, GraduationCap, PenSquare } from "lucide-react";
import { choosePersona } from "@/app/actions";
import { PERSONAS, type Persona } from "@/lib/personas";

// Landing page: pick a demo persona. No accounts or passwords in this app.
export default function Home() {
  return (
    <div className="space-y-12">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-indigo-800 to-violet-700 px-6 py-14 text-white shadow-xl sm:px-12 sm:py-20">
        <div className="absolute -right-24 -top-24 size-80 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-32 left-1/3 size-96 rounded-full bg-violet-400/20 blur-3xl" />
        <div className="relative max-w-2xl">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium tracking-wide ring-1 ring-white/20">
            Launchpad Works · Volunteer learning
          </p>
          <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Short courses that help our volunteers show up ready.
          </h1>
          <p className="mt-5 max-w-xl text-base text-indigo-100 sm:text-lg">
            Admins write courses page by page and publish them when they&apos;re ready. Learners read one page at a
            time and mark the course complete at the end.
          </p>
        </div>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-semibold tracking-tight">Choose a demo persona</h2>
        <p className="mt-1 text-sm text-muted-foreground">No sign-up or password. Switch any time from the menu in the top right.</p>
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <PersonaCard persona={PERSONAS.admin} icon={<PenSquare className="size-6" />} tone="from-indigo-500 to-violet-600" />
          <PersonaCard persona={PERSONAS.learner} icon={<GraduationCap className="size-6" />} tone="from-teal-400 to-emerald-600" />
        </div>
      </section>
    </div>
  );
}

function PersonaCard({ persona, icon, tone }: { persona: Persona; icon: React.ReactNode; tone: string }) {
  return (
    <form action={choosePersona}>
      <input type="hidden" name="persona" value={persona.key} />
      <button
        type="submit"
        className="group flex h-full w-full items-start gap-5 rounded-2xl border bg-card p-6 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
        aria-label={`Continue as ${persona.name}, ${persona.role}`}
      >
        <span className={`grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-md ${tone}`}>{icon}</span>
        <span className="flex-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-primary">{persona.role}</span>
          <span className="mt-1 block text-lg font-semibold">{persona.name}</span>
          <span className="mt-1 block text-sm text-muted-foreground">{persona.blurb}</span>
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary">
            Continue as {persona.name.split(" ")[0]}
            <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
          </span>
        </span>
      </button>
    </form>
  );
}
