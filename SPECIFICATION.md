# Kudos System Specification

## Overview

An internal web feature allowing employees to publicly recognize colleagues by giving "kudos" — a short message of appreciation tied to a specific person. Includes a public feed on the dashboard and administrator-level content moderation to handle spam or inappropriate submissions.

**Stack**: React (Vite) frontend with Tailwind CSS, Supabase (Postgres database, Auth, Row Level Security, and auto-generated REST API via PostgREST).

---

## Functional Requirements

### User Stories

1. As a user, I can select another user from a dropdown/searchable list of colleagues.
2. As a user, I can write a short message of appreciation (max 500 characters) attached to that colleague.
3. As a user, I can submit the kudos, which is stored in the database and timestamped.
4. As a user, I can view a public feed of recent kudos on the main dashboard, showing sender, recipient, message, and time sent.
5. As a user, I cannot send a kudos to myself.
6. As a user, I receive inline validation if my message is empty, exceeds 500 characters, or if I haven't selected a recipient.
7. As an administrator, I can view a moderation queue of all kudos messages, including hidden ones.
8. As an administrator, I can hide a kudos message from the public feed without deleting the underlying record (soft delete), recording who moderated it, when, and why.
9. As an administrator, I can restore a previously hidden kudos message if it was hidden in error.

### Edge Cases Considered

- **Self-kudos**: blocked at both the UI (excluded from recipient list) and the database layer (`CHECK` constraint on `sender_id <> recipient_id`).
- **Oversized messages**: 500-character limit enforced client-side (form validation) and server-side (database constraint).
- **Deleted/deactivated user accounts**: if a recipient's account is later deactivated, their historical kudos remain visible in the feed.

### Descoped for this build (noted deliberately, not an oversight)

- **Hard delete**: the original spec included a permanent-delete option for admins, separate from soft-hide. This build implements soft-hide/restore only (`is_visible` toggle), which covers the primary moderation need. Hard delete was descoped as a v2 addition since soft-delete with an audit trail is generally the safer default for a first release.
- **Rate limiting / duplicate detection**: the original spec proposed limiting users to 5 kudos/hour and flagging duplicate submissions for review. This was descoped for the MVP build given the small scale of testing and internal-only use; the admin moderation queue provides a manual backstop for spam in the meantime.
- **Pagination**: the feed currently loads recent kudos without cursor-based pagination. Fine at demo scale; flagged as a performance follow-up per the original design notes if the kudos volume grows.

---

## Technical Design

### Database Schema (Supabase / Postgres)

**`users`** *(profile table synced from Supabase `auth.users` via trigger)*

| Column | Type | Notes |
|---|---|---|
| `id` | uuid, PK | references `auth.users.id` |
| `email` | text | unique |
| `role` | text | `'user'` \| `'admin'`, default `'user'` |
| `created_at` | timestamptz | default `now()` |

**`kudos`**

| Column | Type | Notes |
|---|---|---|
| `id` | uuid, PK | default `gen_random_uuid()` |
| `sender_id` | uuid, FK → `users.id` | not null |
| `recipient_id` | uuid, FK → `users.id` | not null |
| `message` | text | not null, max 500 chars (checked via constraint) |
| `created_at` | timestamptz | default `now()` |
| `is_visible` | boolean | default `true` — moderation flag |
| `moderated_by` | uuid, FK → `users.id`, nullable | admin who acted |
| `moderated_at` | timestamptz, nullable | |
| `moderation_reason` | text, nullable | e.g. `"spam"`, `"inappropriate"` |

**Constraints**
- `CHECK (sender_id <> recipient_id)` — prevents self-kudos at the DB level.
- `CHECK (char_length(message) <= 500)`.

**Row Level Security (Supabase)**
- `SELECT` on `kudos`: allowed where `is_visible = true` for all authenticated users; admins can additionally `SELECT` all rows regardless of visibility.
- `INSERT` on `kudos`: allowed for any authenticated user, with `sender_id` forced to match `auth.uid()`.
- `UPDATE` on `kudos` (moderation fields): restricted to users where `role = 'admin'`.
- `users`: readable by any authenticated user; users can only update their own profile row.

### API / Data Access

Handled via Supabase's auto-generated PostgREST API and the `@supabase/supabase-js` client:
- Public feed: `SELECT` from `kudos` where `is_visible = true`, ordered by `created_at DESC`, with a Realtime subscription for instant updates.
- Submission: `INSERT` into `kudos` from the authenticated client.
- Moderation: `UPDATE` on `kudos` (`is_visible`, `moderated_by`, `moderated_at`, `moderation_reason`), restricted by RLS to admin role.

### Frontend Components (React + Tailwind)

- `Login` — Supabase Auth sign in / sign up.
- `AuthContext` — provides current user session and role app-wide.
- `Dashboard` — main layout containing `KudosForm` and `KudosFeed`, with a conditional "Admin Queue" link for admins.
- `KudosForm` — recipient dropdown (self excluded), message textarea with live character count, submit button.
- `KudosFeed` — real-time list of visible kudos via Supabase Realtime subscription.
- `AdminModerationQueue` — table of all kudos (visible + hidden) with hide/restore actions and a moderation reason field.
- `AdminRoute` — route guard checking `role === 'admin'` before rendering the moderation queue, as defense in depth alongside RLS.

### Security Considerations

- Auth handled entirely by Supabase Auth; no custom password handling.
- Authorization enforced at the database layer via RLS, not just hidden UI — critical since PostgREST endpoints are directly callable.
- Admin actions are logged (`moderated_by`, `moderated_at`, `moderation_reason`) for accountability.
- `.env.local` (Supabase URL and publishable key) excluded from version control.

---

## Implementation Plan (as executed)

1. Schema & RLS setup in Supabase (`users`, `kudos` tables, constraints, policies).
2. Auth integration — Supabase Auth wired into React via `AuthContext`, synced to the `users` profile table via a trigger.
3. Submission flow — `KudosForm` with client + server-side validation (max length, no self-kudos).
4. Public feed — `KudosFeed` with Realtime subscription.
5. Moderation queue — `AdminModerationQueue`, `AdminRoute` guard, role-based RLS.
6. Manual end-to-end testing: two test accounts, kudos submission, self-kudos block, character limit, role promotion to admin, hide/restore flow confirmed working.

### Testing Performed

- Manual verification of both edge cases (self-kudos blocked, 500-char limit enforced).
- Manual verification of the full moderation flow: promoted a test user to `admin` via the Supabase table editor, confirmed the Admin Queue appeared, hid a kudos with a reason, confirmed it disappeared from the public feed for a non-admin user.
- Confirmed database state directly in Supabase Table Editor after each action to verify RLS and data integrity, not just UI behavior.

### Deployment Considerations

- Environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) kept out of the repository via `.gitignore` (`*.local` pattern).
- Single Supabase project used for this build (dev/demo scale); a production rollout would use separate dev/prod Supabase projects.
