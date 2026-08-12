# Framed — QR Event Photo Wall Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Single-event Next.js app where guests scan a QR to upload photos that appear live on a display screen, and an organizer (via a secret admin link) closes the event and downloads an auto-generated collage.

**Architecture:** Next.js App Router (TS) with three public routes (`/upload/[slug]`, `/display/[slug]`, `/admin/[slug]`) backed by Route Handlers under `app/api/`. Supabase Postgres holds `events`/`photos`; Supabase Storage holds the `photos` bucket and the final collage image. The display page subscribes to Postgres inserts via Supabase Realtime. Collage compositing runs server-side with `sharp` inside the admin "close" route handler.

**Tech Stack:** Next.js 14 (App Router, TypeScript), Supabase (`@supabase/supabase-js`), `sharp` (collage compositing), `qrcode` (QR image generation), Vitest (unit tests), Prettier + Husky + lint-staged (pre-commit), GitHub Actions (CI).

## Global Constraints

- Single event at a time — no multi-event/org accounts, no per-event settings beyond what's listed below (per MVP scope decision).
- Organizer access = secret admin link (`/admin/[slug]?token=...`), no Supabase Auth login.
- Photo cap = 100 photos per event. Crossing the cap auto-closes the event (in addition to an optional time-based `closes_at`).
- On close (auto or manual): generate the collage, then **delete all original photos** from Storage and their `photos` rows — only the collage image remains.
- No per-guest/per-device upload rate limiting (YAGNI for MVP).
- No moderation — uploads appear instantly, no approval step.
- Collage layout = dynamic grid sized by photo count (not a fixed slot count), capped at 100 photos.
- Package manager: npm (no yarn/pnpm lockfile ambiguity).
- Every new project gets a Prettier pre-commit hook (husky + lint-staged) and a GitHub Actions PR workflow (lint/format/test) — per user's global setup standard.

---

## File Structure

```
framed/
├── app/
│   ├── upload/[slug]/page.tsx        # guest upload UI
│   ├── display/[slug]/page.tsx       # live display grid (realtime)
│   ├── admin/[slug]/page.tsx         # organizer dashboard (token-gated)
│   ├── api/
│   │   └── events/[slug]/
│   │       ├── photos/route.ts       # POST: guest photo upload
│   │       └── close/route.ts        # POST: admin close + collage + cleanup
│   ├── layout.tsx
│   └── globals.css
├── lib/
│   ├── supabase/
│   │   ├── server.ts                 # service-role client (server-only)
│   │   └── client.ts                 # anon client (browser, realtime)
│   ├── slug.ts                       # slug + admin token generation
│   ├── grid-layout.ts                # dynamic collage grid math
│   └── collage.ts                    # sharp compositing
├── scripts/
│   └── create-event.ts               # seed script: creates the one event, prints links
├── schema/
│   └── migrations/                   # supabase CLI migrations (events, photos, storage)
├── tests/
│   ├── slug.test.ts
│   ├── grid-layout.test.ts
│   └── collage.test.ts
├── .env.example
├── .github/workflows/ci.yml
├── .husky/pre-commit
├── package.json
├── tsconfig.json
└── next.config.ts
```

---

### Task 1: Project scaffold + CI + pre-commit

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `.env.example`, `.gitignore`
- Create: `.github/workflows/ci.yml`
- Create: `.husky/pre-commit`
- Create: `app/layout.tsx`, `app/globals.css`, `app/page.tsx`

**Interfaces:**
- Produces: npm scripts `dev`, `build`, `lint`, `test`, `format` that every later task's CI run relies on.

- [ ] **Step 1: Scaffold Next.js app**

```bash
npx create-next-app@latest . --typescript --app --no-tailwind --eslint --src-dir=false --import-alias "@/*" --use-npm
```

When prompted, accept defaults (App Router already implied by `--app`).

- [ ] **Step 2: Install runtime + dev dependencies**

```bash
npm install @supabase/supabase-js sharp qrcode
npm install -D vitest @vitejs/plugin-react prettier husky lint-staged @types/qrcode
```

- [ ] **Step 3: Add `.env.example`**

```bash
# .env.example
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
PHOTO_CAP=100
```

- [ ] **Step 4: Add Prettier config**

Create `.prettierrc.json`:

```json
{
  "semi": true,
  "singleQuote": true,
  "trailingComma": "all"
}
```

- [ ] **Step 5: Wire lint-staged in `package.json`**

Add to `package.json`:

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "lint": "next lint",
    "test": "vitest run",
    "format": "prettier --write ."
  },
  "lint-staged": {
    "*.{ts,tsx}": ["eslint --fix", "prettier --write"],
    "*.{css,md,json}": ["prettier --write"]
  }
}
```

- [ ] **Step 6: Init husky and pre-commit hook**

```bash
npx husky init
```

Replace `.husky/pre-commit` contents with:

```bash
npx lint-staged
```

- [ ] **Step 7: Add GitHub Actions CI workflow**

Create `.github/workflows/ci.yml`:

```yaml
name: CI

on:
  pull_request:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'npm'
      - run: npm ci
      - run: npx prettier --check .
      - run: npm run lint
      - run: npm run test
      - run: npm run build
```

- [ ] **Step 8: Add Vitest config**

Create `vitest.config.ts`:

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
  },
});
```

- [ ] **Step 9: Verify scaffold builds**

Run: `npm run build`
Expected: build succeeds (default Next.js starter page).

- [ ] **Step 10: Commit**

```bash
git init
git add -A
git commit -m "chore: scaffold Next.js app with CI and pre-commit hooks"
```

---

### Task 2: Supabase clients + schema migrations + storage bucket

**Files:**
- Create: `lib/supabase/server.ts`, `lib/supabase/client.ts`
- Create: `schema/migrations/<timestamp>_create_events_and_photos.sql` (via Supabase CLI)
- Create: `schema/migrations/<timestamp>_create_photos_bucket.sql` (via Supabase CLI)

**Interfaces:**
- Produces: `getServerClient(): SupabaseClient` (service-role, server-only) and `getBrowserClient(): SupabaseClient` (anon key, browser) — every later task's DB/storage access goes through these.
- Produces: tables `events(id, slug, name, admin_token, created_at, closes_at, status, photo_count, collage_url, collage_generated_at)` and `photos(id, event_id, storage_path, uploaded_at)`.

- [ ] **Step 1: Create server-only Supabase client**

`lib/supabase/server.ts`:

```typescript
import { createClient } from '@supabase/supabase-js';

export function getServerClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } },
  );
}
```

- [ ] **Step 2: Create browser Supabase client**

`lib/supabase/client.ts`:

```typescript
import { createClient } from '@supabase/supabase-js';

export function getBrowserClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
```

- [ ] **Step 3: Generate the schema migration via Supabase CLI**

```bash
npx supabase migration new create_events_and_photos
```

Edit the generated file (path will be `schema/migrations/<timestamp>_create_events_and_photos.sql`) to:

```sql
create table events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  admin_token text not null unique,
  created_at timestamptz not null default now(),
  closes_at timestamptz,
  status text not null default 'open' check (status in ('open', 'closed')),
  photo_count integer not null default 0,
  collage_url text,
  collage_generated_at timestamptz
);

create table photos (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  storage_path text not null,
  uploaded_at timestamptz not null default now()
);

create index photos_event_id_idx on photos(event_id);

alter table events enable row level security;
alter table photos enable row level security;

-- anon can read event status/slug (needed for upload/display pages) and read+insert photos
create policy "anon can read events" on events for select using (true);
create policy "anon can read photos" on photos for select using (true);
create policy "anon can insert photos" on photos for insert with check (true);
-- writes to events (status/collage fields) go through the service-role key only, no anon policy
```

- [ ] **Step 4: Generate the storage bucket migration**

```bash
npx supabase migration new create_photos_bucket
```

Edit the generated file to:

```sql
insert into storage.buckets (id, name, public)
values ('photos', 'photos', true)
on conflict (id) do nothing;

create policy "anon can upload photos"
on storage.objects for insert
with check (bucket_id = 'photos');

create policy "anon can read photos"
on storage.objects for select
using (bucket_id = 'photos');

create policy "service role can delete photos"
on storage.objects for delete
using (bucket_id = 'photos');
```

- [ ] **Step 5: Push migrations**

```bash
npx supabase db push
```

Expected: both migrations apply without error (requires `npx supabase link` to the project first if not already linked).

- [ ] **Step 6: Commit**

```bash
git add lib/supabase schema .env.example
git commit -m "feat: add supabase clients, events/photos schema, photos storage bucket"
```

---

### Task 3: Slug + admin token utility

**Files:**
- Create: `lib/slug.ts`
- Test: `tests/slug.test.ts`

**Interfaces:**
- Produces: `generateSlug(name: string): string`, `generateAdminToken(): string` — used by Task 4's seed script.

- [ ] **Step 1: Write the failing test**

`tests/slug.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { generateSlug, generateAdminToken } from '../lib/slug';

describe('generateSlug', () => {
  it('lowercases, hyphenates, and appends a short random suffix', () => {
    const slug = generateSlug('Amir & Dea Wedding!');
    expect(slug).toMatch(/^amir-dea-wedding-[a-z0-9]{6}$/);
  });

  it('collapses repeated non-alphanumeric characters', () => {
    const slug = generateSlug('  Hello   World  ');
    expect(slug).toMatch(/^hello-world-[a-z0-9]{6}$/);
  });
});

describe('generateAdminToken', () => {
  it('returns a 32-character url-safe token', () => {
    const token = generateAdminToken();
    expect(token).toMatch(/^[a-zA-Z0-9_-]{32}$/);
  });

  it('returns a different token on each call', () => {
    expect(generateAdminToken()).not.toBe(generateAdminToken());
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/slug.test.ts`
Expected: FAIL with "Cannot find module '../lib/slug'"

- [ ] **Step 3: Write minimal implementation**

`lib/slug.ts`:

```typescript
import { randomBytes } from 'crypto';

export function generateSlug(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const suffix = randomBytes(4).toString('hex').slice(0, 6);
  return `${base}-${suffix}`;
}

export function generateAdminToken(): string {
  return randomBytes(24).toString('base64url').slice(0, 32);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/slug.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add lib/slug.ts tests/slug.test.ts
git commit -m "feat: add slug and admin token generation utilities"
```

---

### Task 4: Event seed script

**Files:**
- Create: `scripts/create-event.ts`

**Interfaces:**
- Consumes: `generateSlug`, `generateAdminToken` from `lib/slug.ts`; `getServerClient` from `lib/supabase/server.ts`.
- Produces: a row in `events` and printed upload/display/admin URLs — this is the only way an event gets created (no UI, per admin-scope decision).

- [ ] **Step 1: Write the script**

`scripts/create-event.ts`:

```typescript
import { generateSlug, generateAdminToken } from '../lib/slug';
import { getServerClient } from '../lib/supabase/server';

async function main() {
  const name = process.argv[2];
  if (!name) {
    console.error('Usage: npm run create-event -- "Event Name" [closesInHours]');
    process.exit(1);
  }
  const closesInHours = process.argv[3] ? Number(process.argv[3]) : undefined;

  const slug = generateSlug(name);
  const adminToken = generateAdminToken();
  const closesAt = closesInHours
    ? new Date(Date.now() + closesInHours * 3600_000).toISOString()
    : null;

  const supabase = getServerClient();
  const { error } = await supabase.from('events').insert({
    slug,
    name,
    admin_token: adminToken,
    closes_at: closesAt,
  });

  if (error) {
    console.error('Failed to create event:', error.message);
    process.exit(1);
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  console.log(`Event created: ${name}`);
  console.log(`Upload:  ${siteUrl}/upload/${slug}`);
  console.log(`Display: ${siteUrl}/display/${slug}`);
  console.log(`Admin:   ${siteUrl}/admin/${slug}?token=${adminToken}`);
}

main();
```

- [ ] **Step 2: Add npm script**

Add to `package.json` scripts:

```json
"create-event": "tsx scripts/create-event.ts"
```

Install `tsx`: `npm install -D tsx`

- [ ] **Step 3: Verify manually**

Run: `npm run create-event -- "Test Party" 6`
Expected: prints event created message with three URLs; confirm a row now exists in the `events` table (via Supabase dashboard or `select * from events;`).

- [ ] **Step 4: Commit**

```bash
git add scripts/create-event.ts package.json package-lock.json
git commit -m "feat: add event seed script"
```

---

### Task 5: Guest photo upload — API route

**Files:**
- Create: `app/api/events/[slug]/photos/route.ts`

**Interfaces:**
- Consumes: `getServerClient()` from `lib/supabase/server.ts`.
- Produces: `POST /api/events/[slug]/photos` accepting `multipart/form-data` with field `file`, returning `201 { path: string }` on success, `403 { error: string }` if the event is closed, `404` if the slug doesn't exist. Auto-closes the event (sets `status = 'closed'`) when `photo_count` reaches `PHOTO_CAP` after insert — Task 7's admin close route reuses the same close-and-collage logic via a shared `closeEvent` helper introduced in that task, but for this task inserting past the cap must still succeed (the guest whose upload crosses 100 gets their photo counted) and only then flip status.

- [ ] **Step 1: Implement the route**

`app/api/events/[slug]/photos/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { getServerClient } from '@/lib/supabase/server';

const PHOTO_CAP = Number(process.env.PHOTO_CAP ?? 100);

export async function POST(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  const supabase = getServerClient();

  const { data: event, error: eventError } = await supabase
    .from('events')
    .select('id, status, photo_count')
    .eq('slug', params.slug)
    .single();

  if (eventError || !event) {
    return NextResponse.json({ error: 'Event not found' }, { status: 404 });
  }
  if (event.status === 'closed') {
    return NextResponse.json({ error: 'Event has ended' }, { status: 403 });
  }

  const formData = await req.formData();
  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Missing file' }, { status: 400 });
  }

  const ext = file.name.split('.').pop() || 'jpg';
  const storagePath = `${event.id}/${randomUUID()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('photos')
    .upload(storagePath, file, { contentType: file.type });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  const { error: insertError } = await supabase
    .from('photos')
    .insert({ event_id: event.id, storage_path: storagePath });

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  const newCount = event.photo_count + 1;
  const updates: Record<string, unknown> = { photo_count: newCount };
  if (newCount >= PHOTO_CAP) {
    updates.status = 'closed';
  }
  await supabase.from('events').update(updates).eq('id', event.id);

  return NextResponse.json({ path: storagePath }, { status: 201 });
}
```

- [ ] **Step 2: Verify manually with curl**

Run (after `npm run dev` and creating an event via Task 4's script):

```bash
curl -F "file=@./tests/fixtures/sample.jpg" http://localhost:3000/api/events/<slug>/photos
```

Expected: `201` response with `{"path": "..."}`; confirm a row appears in `photos` and the file appears in the Supabase `photos` storage bucket.

- [ ] **Step 3: Verify cap auto-close**

Manually set an event's `photo_count` to 99 in the Supabase dashboard, upload one more photo, then check `select status from events where slug = '<slug>';`.
Expected: `status` is `closed`.

- [ ] **Step 4: Commit**

```bash
git add app/api/events/[slug]/photos/route.ts
git commit -m "feat: add guest photo upload route with cap auto-close"
```

---

### Task 6: Upload page UI

**Files:**
- Create: `app/upload/[slug]/page.tsx`

**Interfaces:**
- Consumes: `POST /api/events/[slug]/photos` from Task 5.

- [ ] **Step 1: Implement the page**

`app/upload/[slug]/page.tsx`:

```tsx
'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';

export default function UploadPage() {
  const { slug } = useParams<{ slug: string }>();
  const [status, setStatus] = useState<'idle' | 'uploading' | 'done' | 'closed' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setStatus('uploading');
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch(`/api/events/${slug}/photos`, {
      method: 'POST',
      body: formData,
    });

    if (res.status === 403) {
      setStatus('closed');
      return;
    }
    if (!res.ok) {
      const body = await res.json();
      setErrorMessage(body.error ?? 'Upload failed');
      setStatus('error');
      return;
    }
    setStatus('done');
    e.target.value = '';
  }

  if (status === 'closed') {
    return <main className="upload-page"><h1>This event has ended</h1></main>;
  }

  return (
    <main className="upload-page">
      <h1>Share a photo</h1>
      <input
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        disabled={status === 'uploading'}
      />
      {status === 'uploading' && <p>Uploading…</p>}
      {status === 'done' && <p>Photo added! Take another whenever you like.</p>}
      {status === 'error' && <p>Error: {errorMessage}</p>}
    </main>
  );
}
```

- [ ] **Step 2: Verify in browser**

Run: `npm run dev`, visit `http://localhost:3000/upload/<slug>` on desktop, choose an image file.
Expected: shows "Uploading…" then "Photo added!"; the input stays usable for a second upload (multi-photo flow, not single-use).

- [ ] **Step 3: Commit**

```bash
git add app/upload
git commit -m "feat: add guest upload page"
```

---

### Task 7: Grid layout math + collage generation

**Files:**
- Create: `lib/grid-layout.ts`, `lib/collage.ts`
- Test: `tests/grid-layout.test.ts`, `tests/collage.test.ts`

**Interfaces:**
- Produces: `computeGrid(photoCount: number): { cols: number; rows: number }` — used by `generateCollage`.
- Produces: `generateCollage(imageBuffers: Buffer[], tileSize?: number): Promise<Buffer>` — returns a composited JPEG buffer, consumed by Task 8's close route.

- [ ] **Step 1: Write the failing grid-layout test**

`tests/grid-layout.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { computeGrid } from '../lib/grid-layout';

describe('computeGrid', () => {
  it('returns a 1x1 grid for a single photo', () => {
    expect(computeGrid(1)).toEqual({ cols: 1, rows: 1 });
  });

  it('returns a square-ish grid for a perfect square count', () => {
    expect(computeGrid(9)).toEqual({ cols: 3, rows: 3 });
  });

  it('rounds up rows when count is not a perfect square', () => {
    expect(computeGrid(10)).toEqual({ cols: 4, rows: 3 });
  });

  it('caps at 100 photos worth of grid (10x10) for counts above the cap', () => {
    expect(computeGrid(150)).toEqual({ cols: 10, rows: 10 });
  });

  it('returns a 0x0 grid for zero photos', () => {
    expect(computeGrid(0)).toEqual({ cols: 0, rows: 0 });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/grid-layout.test.ts`
Expected: FAIL with "Cannot find module '../lib/grid-layout'"

- [ ] **Step 3: Implement grid layout**

`lib/grid-layout.ts`:

```typescript
const PHOTO_CAP = 100;

export function computeGrid(photoCount: number): { cols: number; rows: number } {
  if (photoCount <= 0) return { cols: 0, rows: 0 };
  const capped = Math.min(photoCount, PHOTO_CAP);
  const cols = Math.ceil(Math.sqrt(capped));
  const rows = Math.ceil(capped / cols);
  return { cols, rows };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/grid-layout.test.ts`
Expected: PASS

- [ ] **Step 5: Write the failing collage test**

`tests/collage.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import sharp from 'sharp';
import { generateCollage } from '../lib/collage';

async function makeSolidJpeg(hex: string): Promise<Buffer> {
  return sharp({
    create: { width: 200, height: 200, channels: 3, background: hex },
  })
    .jpeg()
    .toBuffer();
}

describe('generateCollage', () => {
  it('composites images into a grid image sized to tileSize * grid dimensions', async () => {
    const images = await Promise.all([
      makeSolidJpeg('#ff0000'),
      makeSolidJpeg('#00ff00'),
      makeSolidJpeg('#0000ff'),
      makeSolidJpeg('#ffff00'),
    ]);
    const collage = await generateCollage(images, 100);
    const metadata = await sharp(collage).metadata();
    // 4 photos -> computeGrid(4) = {cols: 2, rows: 2} -> 200x200 at tileSize 100
    expect(metadata.width).toBe(200);
    expect(metadata.height).toBe(200);
    expect(metadata.format).toBe('jpeg');
  });

  it('produces a valid image for a single photo', async () => {
    const collage = await generateCollage([await makeSolidJpeg('#123456')], 100);
    const metadata = await sharp(collage).metadata();
    expect(metadata.width).toBe(100);
    expect(metadata.height).toBe(100);
  });
});
```

- [ ] **Step 6: Run test to verify it fails**

Run: `npx vitest run tests/collage.test.ts`
Expected: FAIL with "Cannot find module '../lib/collage'"

- [ ] **Step 7: Implement collage generation**

`lib/collage.ts`:

```typescript
import sharp from 'sharp';
import { computeGrid } from './grid-layout';

export async function generateCollage(
  imageBuffers: Buffer[],
  tileSize = 300,
): Promise<Buffer> {
  const { cols, rows } = computeGrid(imageBuffers.length);
  const width = cols * tileSize;
  const height = rows * tileSize;

  const tiles = await Promise.all(
    imageBuffers.slice(0, cols * rows).map(async (buf, i) => {
      const resized = await sharp(buf)
        .resize(tileSize, tileSize, { fit: 'cover' })
        .toBuffer();
      return {
        input: resized,
        left: (i % cols) * tileSize,
        top: Math.floor(i / cols) * tileSize,
      };
    }),
  );

  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: '#000000',
    },
  })
    .composite(tiles)
    .jpeg({ quality: 85 })
    .toBuffer();
}
```

- [ ] **Step 8: Run test to verify it passes**

Run: `npx vitest run tests/collage.test.ts`
Expected: PASS

- [ ] **Step 9: Commit**

```bash
git add lib/grid-layout.ts lib/collage.ts tests/grid-layout.test.ts tests/collage.test.ts
git commit -m "feat: add dynamic grid layout and collage compositing"
```

---

### Task 8: Admin close route — collage generation + photo cleanup

**Files:**
- Create: `app/api/events/[slug]/close/route.ts`

**Interfaces:**
- Consumes: `getServerClient()`, `generateCollage()` from Task 7.
- Produces: `POST /api/events/[slug]/close?token=<admin_token>` → `200 { collageUrl: string }`, `401` on bad token, `404` on missing event, `409` if already closed with a collage. This is the single place that: downloads all photo bytes, generates the collage, uploads it to storage, deletes original storage objects + `photos` rows, and marks the event closed with `collage_url` set.

- [ ] **Step 1: Implement the route**

`app/api/events/[slug]/close/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getServerClient } from '@/lib/supabase/server';
import { generateCollage } from '@/lib/collage';

export async function POST(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  const token = req.nextUrl.searchParams.get('token');
  const supabase = getServerClient();

  const { data: event, error: eventError } = await supabase
    .from('events')
    .select('id, admin_token, collage_url')
    .eq('slug', params.slug)
    .single();

  if (eventError || !event) {
    return NextResponse.json({ error: 'Event not found' }, { status: 404 });
  }
  if (token !== event.admin_token) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
  }
  if (event.collage_url) {
    return NextResponse.json({ error: 'Collage already generated' }, { status: 409 });
  }

  const { data: photos, error: photosError } = await supabase
    .from('photos')
    .select('id, storage_path')
    .eq('event_id', event.id);

  if (photosError) {
    return NextResponse.json({ error: photosError.message }, { status: 500 });
  }

  const imageBuffers = await Promise.all(
    (photos ?? []).map(async (photo) => {
      const { data, error } = await supabase.storage.from('photos').download(photo.storage_path);
      if (error || !data) throw new Error(`Failed to download ${photo.storage_path}`);
      return Buffer.from(await data.arrayBuffer());
    }),
  );

  const collageBuffer = await generateCollage(imageBuffers);
  const collagePath = `collages/${event.id}.jpg`;

  const { error: uploadError } = await supabase.storage
    .from('photos')
    .upload(collagePath, collageBuffer, { contentType: 'image/jpeg', upsert: true });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  const { data: publicUrlData } = supabase.storage.from('photos').getPublicUrl(collagePath);

  if (photos && photos.length > 0) {
    await supabase.storage.from('photos').remove(photos.map((p) => p.storage_path));
    await supabase.from('photos').delete().eq('event_id', event.id);
  }

  await supabase
    .from('events')
    .update({
      status: 'closed',
      collage_url: publicUrlData.publicUrl,
      collage_generated_at: new Date().toISOString(),
    })
    .eq('id', event.id);

  return NextResponse.json({ collageUrl: publicUrlData.publicUrl });
}
```

- [ ] **Step 2: Verify manually**

Upload 2-3 photos to a test event (Task 5/6 flow), then run:

```bash
curl -X POST "http://localhost:3000/api/events/<slug>/close?token=<admin_token>"
```

Expected: `200` with `{"collageUrl": "https://...collages/<id>.jpg"}`. Confirm in Supabase dashboard: `photos` rows for that event are gone, the `photos` storage bucket's originals for that event are gone, `collages/<id>.jpg` exists, and `events.status` is `closed`.

- [ ] **Step 3: Verify auth rejection**

Run: `curl -X POST "http://localhost:3000/api/events/<slug>/close?token=wrong"`
Expected: `401` with `{"error": "Invalid token"}`.

- [ ] **Step 4: Commit**

```bash
git add app/api/events/[slug]/close
git commit -m "feat: add admin close route with collage generation and photo cleanup"
```

---

### Task 9: Display page with realtime updates

**Files:**
- Create: `app/display/[slug]/page.tsx`

**Interfaces:**
- Consumes: `getBrowserClient()` from `lib/supabase/client.ts`, subscribes to `postgres_changes` INSERT events on `photos` filtered by `event_id`.

- [ ] **Step 1: Implement the page**

`app/display/[slug]/page.tsx`:

```tsx
'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { getBrowserClient } from '@/lib/supabase/client';

type Photo = { id: string; storage_path: string };

export default function DisplayPage() {
  const { slug } = useParams<{ slug: string }>();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [eventId, setEventId] = useState<string | null>(null);
  const [collageUrl, setCollageUrl] = useState<string | null>(null);
  const supabase = getBrowserClient();

  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function init() {
      const { data: event } = await supabase
        .from('events')
        .select('id, collage_url')
        .eq('slug', slug)
        .single();
      if (!event) return;
      setEventId(event.id);
      setCollageUrl(event.collage_url);

      const { data: existingPhotos } = await supabase
        .from('photos')
        .select('id, storage_path')
        .eq('event_id', event.id)
        .order('uploaded_at', { ascending: false });
      setPhotos(existingPhotos ?? []);

      channel = supabase
        .channel(`photos-${event.id}`)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'photos', filter: `event_id=eq.${event.id}` },
          (payload) => {
            setPhotos((prev) => [payload.new as Photo, ...prev]);
          },
        )
        .subscribe();
    }

    init();
    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, [slug]);

  const bucketUrl = process.env.NEXT_PUBLIC_SUPABASE_URL + '/storage/v1/object/public/photos/';

  if (collageUrl) {
    return (
      <main className="display-page">
        <h1>Event ended — final collage</h1>
        <img src={collageUrl} alt="Event collage" style={{ maxWidth: '100%' }} />
      </main>
    );
  }

  return (
    <main className="display-page">
      <div className="photo-grid">
        {photos.map((photo) => (
          <img key={photo.id} src={bucketUrl + photo.storage_path} alt="" />
        ))}
      </div>
    </main>
  );
}
```

- [ ] **Step 2: Enable Realtime on the `photos` table**

In the Supabase dashboard (Database → Replication), enable Realtime for the `photos` table, or run:

```sql
alter publication supabase_realtime add table photos;
```

Add this to the Task 2 migration file (append it before pushing) so it's tracked in version control.

- [ ] **Step 3: Verify manually**

Open `/display/<slug>` in one browser tab and `/upload/<slug>` in another. Upload a photo from the upload tab.
Expected: the new photo appears in the display tab within ~1-2 seconds without a manual refresh.

- [ ] **Step 4: Verify collage view**

After running Task 8's close flow for that event, refresh `/display/<slug>`.
Expected: page shows "Event ended — final collage" and renders the collage image instead of the live grid.

- [ ] **Step 5: Commit**

```bash
git add app/display
git commit -m "feat: add realtime display page with post-close collage view"
```

---

### Task 10: Admin dashboard page

**Files:**
- Create: `app/admin/[slug]/page.tsx`

**Interfaces:**
- Consumes: `POST /api/events/[slug]/close` from Task 8.

- [ ] **Step 1: Implement the page**

`app/admin/[slug]/page.tsx`:

```tsx
'use client';

import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { getBrowserClient } from '@/lib/supabase/client';

type EventRow = {
  name: string;
  status: string;
  photo_count: number;
  collage_url: string | null;
};

export default function AdminPage() {
  const { slug } = useParams<{ slug: string }>();
  const token = useSearchParams().get('token') ?? '';
  const [event, setEvent] = useState<EventRow | null>(null);
  const [closing, setClosing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const supabase = getBrowserClient();

  async function loadEvent() {
    const { data } = await supabase
      .from('events')
      .select('name, status, photo_count, collage_url')
      .eq('slug', slug)
      .single();
    setEvent(data);
  }

  useEffect(() => {
    loadEvent();
  }, [slug]);

  async function handleClose() {
    setClosing(true);
    setErrorMessage('');
    const res = await fetch(`/api/events/${slug}/close?token=${encodeURIComponent(token)}`, {
      method: 'POST',
    });
    if (!res.ok) {
      const body = await res.json();
      setErrorMessage(body.error ?? 'Failed to close event');
      setClosing(false);
      return;
    }
    await loadEvent();
    setClosing(false);
  }

  if (!event) return <main className="admin-page"><p>Loading…</p></main>;

  return (
    <main className="admin-page">
      <h1>{event.name}</h1>
      <p>Status: {event.status}</p>
      <p>Photos uploaded: {event.photo_count}</p>
      {errorMessage && <p className="error">{errorMessage}</p>}
      {event.collage_url ? (
        <>
          <img src={event.collage_url} alt="Event collage" style={{ maxWidth: 400 }} />
          <a href={event.collage_url} download>
            Download collage
          </a>
        </>
      ) : (
        <button onClick={handleClose} disabled={closing}>
          {closing ? 'Closing event…' : 'Close event & generate collage'}
        </button>
      )}
    </main>
  );
}
```

- [ ] **Step 2: Verify manually**

Create a fresh event (Task 4), visit its printed admin URL, upload a couple of photos via the upload page, then click "Close event & generate collage" on the admin page.
Expected: button shows "Closing event…", then the page re-renders showing the collage image and a working "Download collage" link.

- [ ] **Step 3: Verify wrong-token rejection**

Visit `/admin/<slug>?token=wrong-token` and click close.
Expected: error message "Invalid token" shown, event remains open.

- [ ] **Step 4: Commit**

```bash
git add app/admin
git commit -m "feat: add admin dashboard page"
```

---

### Task 11: QR code on admin page + basic styling

**Files:**
- Modify: `app/admin/[slug]/page.tsx`
- Modify: `app/globals.css`

**Interfaces:**
- Consumes: `qrcode` package (installed in Task 1) to render the upload URL as a QR code the organizer can display/print.

- [ ] **Step 1: Add QR code rendering to the admin page**

In `app/admin/[slug]/page.tsx`, add near the top of the component:

```tsx
import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
```

Add state and effect (inside the component, after the existing `useEffect`):

```tsx
const qrCanvasRef = useRef<HTMLCanvasElement>(null);

useEffect(() => {
  if (!qrCanvasRef.current) return;
  const uploadUrl = `${window.location.origin}/upload/${slug}`;
  QRCode.toCanvas(qrCanvasRef.current, uploadUrl, { width: 200 });
}, [slug]);
```

Add the canvas to the JSX, inside the `!event.collage_url` branch, before the close button:

```tsx
<canvas ref={qrCanvasRef} />
<p>Guests scan this to upload photos.</p>
```

- [ ] **Step 2: Add minimal shared styling**

Append to `app/globals.css`:

```css
body {
  font-family: system-ui, sans-serif;
  margin: 0;
  padding: 1.5rem;
  background: #111217;
  color: #e0e0e8;
}

.photo-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 4px;
}

.photo-grid img {
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
}

button {
  font-size: 1rem;
  padding: 0.6rem 1.2rem;
  border-radius: 4px;
  border: 1px solid #2e4a78;
  background: #1f2d4a;
  color: #7aabf5;
  cursor: pointer;
}

.error {
  color: #f2495c;
}
```

- [ ] **Step 3: Verify manually**

Visit `/admin/<slug>?token=<token>` for an open event.
Expected: a scannable QR code renders that, when scanned by a phone on the same network (or opened directly), lands on `/upload/<slug>`.

- [ ] **Step 4: Commit**

```bash
git add app/admin/[slug]/page.tsx app/globals.css
git commit -m "feat: add QR code and base styling to admin page"
```

---

## Self-Review Notes

- **Spec coverage:** organizer creates event → Task 4 (seed script + printed QR-ready link). Guest upload → Tasks 5-6. Live display → Task 9. Event closing (manual + cap auto-close) → Tasks 5 (cap) and 8/10 (manual). Collage generation + download → Tasks 7-8, 10. Photo retention (auto-delete after collage) → Task 8 Step 1 cleanup. Free-tier note requires no code change (informational).
- **Deviation from draft data model:** the spec's separate `collages` table was collapsed into `collage_url`/`collage_generated_at` columns on `events`, since the MVP is single-event with at most one collage ever generated — a join table would carry zero rows beyond one, per the Global Constraints' single-event scope.
- **Open question resolutions baked into constraints:** Realtime (not polling) for the display page; secret-link admin (no Supabase Auth); auto-delete originals post-collage; dynamic capped grid; no per-guest rate limiting — all reflected above, not left as TODOs.
