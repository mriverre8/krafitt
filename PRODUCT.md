# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Lifters who train strength/hypertrophy regularly and follow a structured program in blocks of weeks. They open Krafitt on their phone in the gym, between sets, often one-handed, sweaty and under harsh gym lighting, to see what today asks of them and to log weight and reps for each set. Secondary: people a routine is shared with (members, recipients of a sent routine), who read the plan and history and may save their own copy.

## Product Purpose

Krafitt is a gym progress tracker: build multi-week routines (or standalone repeatable workouts), train the day the routine puts in front of you, and log every set as you do it. Success is a lifter who opens the app, sees today's workout immediately, logs each set in seconds, and can tell at a glance whether they beat last time.

## Positioning

A guided cursor over the `week × day` plan: the home screen shows only the pending workout of the active routine and does not move until that day is finished or skipped. Every set shows what it was the last time it came round and whether the new entry went up, down or held. Only weights and reps: no social feed, no calorie counting, no gamification.

## Operating Context

- Used mid-workout on a phone (installable PWA with a bottom bar when standalone); desktop is secondary (planning, history).
- Set-by-set logging: fields stay locked until the workout is started; a set unlocks only when the previous one of the same exercise is filled; filling the last set closes the session.
- Routine editor: N weeks (or open-ended) × M days, exercises, sets with rep prescription (range, fixed, AMRAP), technique, drop sets and rest-pause.
- History: per-exercise grid of sets × weeks, with up/down/missed/upcoming states and summary stats (adherence, volume, records, stalled exercises, effort).
- Sharing: members by name or username, requests inbox, public routines and workouts on profiles, follows, send a copy.

## Capabilities and Constraints

- Next.js 16 App Router, server actions, Prisma 7/PostgreSQL, BetterAuth (email/password, Google, GitHub), Tailwind 4 with CSS-first tokens in `src/app/globals.css` and shared class strings in `src/lib/ui.ts`, lucide-react icons, Zustand.
- Light and dark themes, resolved server-side from a cookie; both must remain.
- i18n: English (source), Spanish, Catalan; every copy change lands in all three dictionaries.
- The set-logging flow (order, locking, validation) is fixed; redesign may change its look, not its logic.
- `maximumScale: 1` is pinned to stop iOS zooming into small fields.

## Brand Commitments

- Name stays **Krafitt**. The current logo/wordmark and its colours are not binding: the user will design a new logo from the new visual identity.
- Must not feel: wellness-soft (pastel, pillowy), aggressive/gamer (black + neon, "beast mode"), generic SaaS template, or less legible in the gym than today.

## Evidence on Hand

No testimonials, user counts, press or real photography. Landing previews are illustrative product UI. Do not invent customers, metrics or claims.

## Product Principles

1. Today first: the next set is always the most visible thing on screen.
2. Numbers are the content: weights, reps and their change versus last time outrank decoration.
3. One hand, one glance: targets sized and contrasted for a sweaty thumb under gym light.
4. Honest progress: show up, down, missed and stalled plainly; never inflate.
5. Nothing logged is ever rewritten; the UI never implies otherwise.

## Accessibility & Inclusion

Text contrast at least WCAG AA in both themes, 44px touch targets on phones, visible focus, `prefers-reduced-motion` respected for every animation.
