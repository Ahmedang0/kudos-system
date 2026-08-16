# Kudos System

An internal employee recognition app that lets colleagues send each other "kudos" — short public messages of appreciation — with a real-time feed and admin content moderation.

Built as part of Datacom's Forage simulation, *Automation AI Accelerator: From Co-pilot to Autonomous Agent*, using a spec-driven development process: requirements and design were written up front in [`SPECIFICATION.md`](./SPECIFICATION.md), reviewed and refined, then approved for AI-assisted implementation.

## Features

- Send a kudos to a colleague with a short appreciation message (max 500 characters)
- Public dashboard feed showing recent kudos in real time
- Users cannot send kudos to themselves (enforced client-side and at the database level)
- Admin moderation queue to hide or restore inappropriate/spam kudos, with a logged reason and moderator
- Role-based access enforced via database-level Row Level Security, not just UI hiding

## Stack

- **Frontend**: React (Vite), Tailwind CSS
- **Backend**: Supabase — Postgres database, Auth, Row Level Security, real-time subscriptions

## Getting Started

### 1. Clone and install

```bash
git clone https://github.com/Ahmedang0/kudos-system.git
cd kudos-system
npm install
```

### 2. Set up Supabase

- Create a free project at [supabase.com](https://supabase.com)
- In the SQL Editor, run the contents of [`supabase_setup.sql`](./supabase_setup.sql) to create the `users` and `kudos` tables, constraints, and Row Level Security policies
- In Settings → API, copy your **Project URL** and **publishable (anon) key**

### 3. Configure environment variables

Create a `.env.local` file in the project root:

```env
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON_KEY=your-publishable-key
```

### 4. Run locally

```bash
npm run dev
```

### 5. Testing admin features

Sign up a user through the app, then in Supabase's Table Editor, open the `users` table and change that user's `role` from `user` to `admin`. Log back in to access the Admin Queue.

## Project Structure

```
src/
  components/
    AdminRoute.jsx        # Route guard for admin-only pages
    KudosFeed.jsx          # Real-time public feed
    KudosForm.jsx          # Submission form with validation
  context/
    AuthContext.jsx        # Supabase auth/session/role state
  lib/
    supabase.js             # Supabase client setup
  pages/
    AdminModerationQueue.jsx
    Dashboard.jsx
    Login.jsx
supabase_setup.sql         # Database schema, constraints, RLS policies
SPECIFICATION.md           # Full requirements and technical design
```

## Design Decisions & Scope

See [`SPECIFICATION.md`](./SPECIFICATION.md) for full requirements, database design, and a list of items deliberately descoped for this build (hard delete, rate limiting, pagination), along with the reasoning behind each.
