# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two audiences:

- **Organizers** — hosts of live events (concerts, weddings, parties). Sign up with email/password, create an event, share a QR code, watch photos land live, and download a collage when the event wraps.
- **Guests** — event attendees. No account, no app install. Scan a QR code on their phone, upload photos straight from camera or gallery, see nothing else.

## Product Purpose

Framed turns a live event into a shared, real-time photo wall: guests upload photos by scanning a QR code, uploads appear instantly on a big shared display (projector/TV), and at the end the organizer downloads one auto-generated collage of everything. Success is a guest uploading in under 10 seconds with zero friction, and an organizer walking away with a single memento image without manually curating anything.

## Positioning

Zero-friction guest side (scan → upload → done, no account, no app) paired with a single auto-generated collage at close — versus competitors that require guest sign-in or leave the organizer to manually curate and assemble the final memento.

## Operating Context

- Live, in-person events: concerts, parties, weddings. The display screen runs on a projector or TV visible to the room.
- Guests are on their own phones, on venue wifi or cellular, uploading mid-event — upload has to work fast and one-handed.
- Organizer manages the event from a phone or laptop, likely away from the display screen itself (admin dashboard is a separate route from the display).
- One event is live and displayed at a time per event slug; the platform itself supports multiple organizers each running their own events independently.

## Capabilities and Constraints

- Guest upload: single photo per submission, camera or gallery, no login, no moderation/approval step — photos appear instantly.
- Display: realtime grid via Supabase Realtime (not polling), switches to the final collage once the event closes.
- Event lifecycle: open → closed. Closes manually (organizer) or automatically at a 100-photo cap. On close, a collage is generated and all original photos are deleted from storage — only the collage remains afterward.
- Collage: dynamic grid sized to photo count (not a fixed slot layout), capped at 100 photos, generated server-side.
- Organizer access: Supabase Auth (email/password, self-serve signup), gates `/admin/**` and event-management actions. No admin approval or invite step — anyone who signs up can create and manage their own events.
- No per-guest upload rate limiting.
- Stack: Next.js (App Router, TypeScript), Supabase (Postgres + Storage + Realtime + Auth), `sharp` for collage compositing — already implemented, not an open decision.

## Brand Commitments

"Framed" is a working name only. No logo, palette, typography, or voice has been decided — open for a visual identity to be established from scratch.

## Evidence on Hand

No real event photos, testimonials, or case studies exist yet. Any UI mockups or demo content must use clearly placeholder/synthetic imagery, not fabricated event photos or customer quotes.

## Product Principles

1. Guest friction is the enemy — every extra tap or field between "scan" and "photo appears on screen" is a design failure.
2. The display screen is a performance surface, not a dashboard — it's watched by a room, not operated by one person.
3. The collage is the product's memory — it's the one artifact that outlives the event, so its quality matters more than any single uploaded photo.
4. Organizer tooling stays out of the guest's way entirely — different routes, different audiences, no shared chrome required.
