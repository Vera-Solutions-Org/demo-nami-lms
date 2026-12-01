# Schema

> **Phase:** Build. Source of truth: `db/migrations/`. Update this file in the same change as any migration.

## Core tables (`public`)
| Table | Key columns | Notes |
|---|---|---|
| `people` | `id`, `full_name`, `email` (unique), `role` | `role` ∈ learner · facilitator · coordinator |
| `courses` | `id`, `slug` (unique), `title`, `description`, `requires_live_session` | Interview Ready = true; Resume Basics = false |
| `modules` | `id`, `course_id`, `position` (1…n), `title`, `minutes` | Unique `(course_id, position)` |
| `enrollments` | `id`, `learner_id`, `course_id`, `enrolled_at`, `completed_at`, `completed_by` | Unique `(learner_id, course_id)`. `completed_at` null = not completed. `completed_by` = coordinator id when recorded by hand, null when automatic |
| `module_progress` | `enrollment_id`, `module_id`, `completed_at` | PK `(enrollment_id, module_id)` |
| `live_sessions` | `id`, `course_id`, `facilitator_id`, `title`, `starts_at`, `duration_minutes`, `location`, `capacity` | Workshops |
| `session_registrations` | `id`, `session_id`, `learner_id`, `registered_at` | Unique `(session_id, learner_id)`. **No attendance is stored today** |

## Analytics (`analytics.events`)
`event_name`, `learner_id`, `course_id`, `session_id`, `module_position`, `occurred_at` (when it happened), `recorded_at` (when the system learned it), `props` (jsonb).

| Event | When | Notes |
|---|---|---|
| `course_enrolled` | Learner enrolls | |
| `module_completed` | Module marked complete | `module_position` 1…n |
| `session_registered` | Learner registers for a workshop | |
| `session_attended` | Attendance recorded | Today back-filled by the coordinator: `recorded_at` lags `occurred_at` |
| `course_completed` | Completion recorded | |
| `certificate_page_viewed` | Learner checks status | `props.status_shown` |
| `certificate_downloaded` | Learner downloads certificate | |
| `roster_page_viewed` | Facilitator opens a roster | `props.facilitator_id` |
| `support_ticket_created` | Learner contacts support | `props.topic` |

## Migration rules
- New file per change: `db/migrations/NNN_short_name.sql`, next number in sequence.
- **Never edit a migration that has been applied.** Add a new one.
- Applying a migration (`npm run db:migrate`) needs a person's approval.
