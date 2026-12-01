import Link from "next/link";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PERSONAS } from "@/lib/personas";

export default function Home() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Choose who you are</h1>
        <p className="text-muted-foreground">Stepladder has no login in this demo. Each area acts as one person.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {PERSONAS.map((p) => (
          <Link key={p.href} href={p.href} className="block">
            <Card className="h-full transition-colors hover:border-foreground/30">
              <CardHeader>
                <CardTitle>{p.name}</CardTitle>
                <CardDescription>
                  <span className="font-medium text-foreground">{p.role}.</span> {p.blurb}
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
