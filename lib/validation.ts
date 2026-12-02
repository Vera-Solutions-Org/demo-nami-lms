import { z } from "zod";

// Shared input schemas for Server Actions (R4). Actions live in "use server" files, which may only export
// async functions, so shared schemas live here.

/** A database id: a positive whole number. */
export const Id = z.number().int().positive();

/** A course slug as made by `slugify` in lib/domain/course.ts. */
export const Slug = z.string().regex(/^[a-z0-9-]+$/).max(120);
