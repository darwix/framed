# Framed

Guests scan a code and upload photos straight to a live screen at your event — no
account, no app. When it's over, download one collage of everything the room shared.

<p>
  <img src="docs/home.png" width="49%" alt="Homepage" />
  <img src="docs/event-invitation.png" width="49%" alt="Admin — QR and event controls" />
</p>
<p>
  <img src="docs/photo-wall.png" width="49%" alt="The live wall" />
  <img src="docs/finished.png" width="49%" alt="Admin — collage ready to download" />
</p>

## Stack

- Next.js (App Router, TypeScript)
- Supabase — Postgres, Storage, Realtime, Auth
- `sharp` for collage compositing, `qrcode` for the guest-upload QR

## Routes

| Route            | What it is                                                      |
| ---------------- | --------------------------------------------------------------- |
| `/`              | Marketing page + "Start an event"                               |
| `/login`         | Sign in / sign up (Supabase Auth)                               |
| `/dashboard`     | Signed-in organizer's event list + create form                  |
| `/admin/[slug]`  | Manage one event — QR, copy link, close & generate collage      |
| `/upload/[slug]` | Guest upload page (public, no auth)                             |
| `/[slug]`        | The wall — live photo grid, switches to the collage once closed |

## Setup

1. Create a Supabase project.
2. Run the SQL in `schema/migrations/` against it, in filename order (paste into the
   SQL editor, or `supabase db push` if you have the CLI working on your platform —
   it doesn't ship a Windows x64 binary via npm as of this writing).
3. Copy `.env.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Project Settings → API
   - `SUPABASE_SERVICE_ROLE_KEY` — same page, the `service_role` secret (server-only, never expose client-side)
4. `npm install`
5. `npm run dev`

## Scripts

```bash
npm run dev           # local dev server
npm run build          # production build
npm run test            # vitest
npm run lint              # eslint
npm run format             # prettier --write
npm run create-event -- "Event Name" [closesInHours]   # seed an event with no owner via the CLI
```

## How it works

- Guests upload with no account; photos appear on the wall in real time via Supabase
  Realtime, no polling.
- An event auto-closes at 100 photos, or the organizer can close it manually from
  `/admin/[slug]`.
- Closing generates one collage (dynamic grid, framed in a cream card matching the
  admin preview) and deletes the original photos from storage — only the collage
  remains afterward.
- Any signed-up user can create and manage their own events; `/admin/[slug]` checks
  ownership server-side and 404s for anyone who isn't the owner (or isn't signed in).
