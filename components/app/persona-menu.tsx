"use client";

import Link from "next/link";
import { ChevronDown, LayoutGrid, Repeat } from "lucide-react";
import { switchPersona } from "@/app/actions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Persona } from "@/lib/personas";

export function PersonaMenu({ persona }: { persona: Persona }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex items-center gap-2.5 rounded-full border bg-card py-1 pl-1 pr-3 text-left shadow-xs transition hover:bg-muted"
        data-testid="persona-menu"
      >
        <span className="grid size-8 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-accent-foreground">
          {persona.initials}
        </span>
        <span className="hidden leading-tight sm:block">
          <span className="block text-sm font-medium">{persona.name}</span>
          <span className="block text-xs text-muted-foreground">{persona.role}</span>
        </span>
        <ChevronDown className="size-4 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <span className="block text-sm font-medium text-foreground">{persona.name}</span>
          <span className="block text-xs text-muted-foreground">{persona.role} · demo persona</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={persona.home}>
            <LayoutGrid /> {persona.key === "admin" ? "Manage courses" : "My courses"}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => switchPersona()}>
          <Repeat /> Switch persona
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
