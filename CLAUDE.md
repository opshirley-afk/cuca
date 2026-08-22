# CLAUDE.md — Second Brain (Segundo Cérebro)

> Project memory for Claude Code. Read before any task. Keep it alive: record decisions and conventions here. The product UI is in **Portuguese (BR)**; code identifiers/enums are in **English**; area names stay in Portuguese (they are user-facing labels).

## What we're building

A personal app for **capturing, auto-triaging, and retrieving notes**. The user (Shirley) throws in anything she wants to keep (link, screenshot, audio, text, social post) and the app decides on its own what it is and where it goes: appointment, task, note, project, or collection. The core is **frictionless capture \+ automatic organization by AI \+ trustworthy retrieval**. Full spec in `PRD-Second-Brain.md`.

## Stack

- **Next.js (App Router) as a PWA** — front \+ API routes in one project; runs on phone and laptop; registers a **share target**.  
- **Supabase** — Postgres (data), Auth, Storage (media: screenshots/audio).  
- **Vercel** — hosting and deploys.  
- **OpenAI API** — triage engine (classification/decomposition). Use structured/JSON output. The engine is a single isolated module (`lib/triage`), so the provider can be swapped later without touching the rest.  
- **Google Calendar API** — appointments (source of truth), on the [**shirley.pazz@gmail.com**](mailto:shirley.pazz@gmail.com) calendar.  
- TypeScript. Tailwind for styling. No unnecessary libraries.

## Object model (core — do not deviate)

Every item has **two axes**: a **TYPE** (behavior/destination) and **1–2 AREAS** (theme).

### Types (5) — `code` (Portuguese label)

- **`appointment`** (Compromisso) — has date \+ time → always created in **Google Calendar** (store `google_event_id`).  
- **`task`** (Tarefa) — an action you complete. `status`: `open`/`done`; **`overdue`** is derived (open \+ past `due_at`). May have deadline, recurrence (habit), priority, payload.  
- **`note`** (Nota) — reference to consult/keep. **Content to consume (read/watch/listen) defaults to `note`**, and can be **promoted to a `task`** with one tap if she wants a reminder to act on it.  
- **`project`** (Projeto) — a group of **tasks** under a theme (to execute). **Auto-completes (`status='done`) when all its tasks are done.** Deadline optional. Wishlist-style projects (groceries, courses) that she doesn't intend to finish are retired via **archive**, not completion. Must always have a **next step** (see below).  
- **`collection`** (Coleção) — a group of **ideas/fragments** under a theme (to decide/mature).

### Tie-break rules (classification) — make these explicit

- **Appointment vs Task:** it's an `appointment` **only if it has date AND time** (it happens at a moment). A task with just a deadline stays a `task` (deadline \= when it's *due*, not when it *happens*).  
- **Task vs Note:** is there an action to perform → `task`; is it just to keep/consult → `note`. **Content to read/watch/listen defaults to `note`**, promotable to `task`.  
- **Project vs Collection:** members are tasks-to-do → `project`; members are ideas-to-decide → `collection`.  
- **Note vs Collection:** a single standalone reference → `note`; a theme that accumulates fragments over time to mature → `collection`.  
- When still genuinely ambiguous (type and/or theme) → **do not guess**; set `triage_state='needs_clarification'` and ask.

### "Next step" (concrete definition)

The **next open task to act on** in a project — in practice the top `open` task. A project with **zero open tasks** is flagged **"no next step"** (stalled) so it never dies silently. On project creation, the app suggests this first task (accept in one tap).

### Areas (14) — theme; 1–2 per item; **property of the item** (defaults from container, editable). Portuguese labels:

Estudos Pessoais · Desenvolvimento Profissional · Vida no Trabalho · Carreira · Negócios & Projetos · Financeiro · Saúde Física · Cuidados Pessoais · Saúde Mental · Família & Relacionamentos · Casa & Rotina · Criação & Produção · Cultura & Referências · Metas & Visão (cross-cutting — never alone).

### Relations — `code`

`belongs_to` (task→project, idea→collection) · `supports` (note→project/collection) · `links_to` (project→appointment) · `graduates_to` (collection→project) · `nests` (container⊃container) · `precedes` (order between tasks).

### States (two orthogonal axes)

- **`triage_state`**: `captured` → `triaged` → (`needs_clarification` when AI isn't confident).  
- **`status`** (completion, for task/project): `open` / `done`. **`overdue`** derived for tasks. `archived_at` retires items manually.

## Flows

1. **Capture** — quick-add in app (text/link/image/audio) \+ share target on phone.  
2. **Triage** (LLM) — decompose (1 capture → N items), classify (type \+ areas), group into existing themes, reconcile overlapping themes, route to destination.  
3. **Needs clarification** — low confidence (type and/or theme) → don't guess; ask with the most likely options \+ "create new".  
4. **Next step** — every project is born with a suggested first task.  
5. **Retrieval — single dashboard:**  
   - **Calendar with Day / Week / Month views.** Appointments (always date+time) and **tasks that have a deadline** appear on their date.  
   - **"Anytime / Backlog" panel** beside the calendar for **tasks without a deadline** — grouped by project/area, always visible so nothing is lost. Drag one onto a day to schedule it.  
   - **Acervo (notes)** searchable by term and by area; **area filter** cuts across checklist, collections, and notes.  
   - Consolidated view of appointments (Google Calendar) \+ tasks (app store) side by side.

## MVP scope (build first, in this order)

See `PRD-Second-Brain.md` §9 and stories US-01..US-09, US-14. Order of attack:

1. Data model (`schema.sql`).  
2. Vertical slice: capture text → save → list (no AI). Deploy.  
3. Triage engine \+ `needs_clarification` state.  
4. Google Calendar (appointments). Projects/Collections. Share target. Dashboard \+ search.

Out of MVP: OCR/transcription, advanced auto-grouping, sequencing, graduation/nesting, Instagram, semantic search. **WhatsApp is not part of the product.**

## How to work in this repo (rules for Claude Code)

- **One story at a time, in a small PR.** Plan (plan mode), I approve, then implement.  
- **Vertical slices**: always ship something that runs end-to-end before going deeper.  
- **Write tests** for each story (happy path \+ 1 error) and run them before calling it done.  
- **Small, frequent commits; deploy early and often.**  
- Never invent a 6th type or a new area without an explicit decision logged here.  
- Never classify a low-confidence item silently — it goes to `needs_clarification`.

## Environment variables (.env.local)

NEXT\_PUBLIC\_SUPABASE\_URL=

NEXT\_PUBLIC\_SUPABASE\_ANON\_KEY=

SUPABASE\_SERVICE\_ROLE\_KEY=

OPENAI\_API\_KEY=

GOOGLE\_CLIENT\_ID=

GOOGLE\_CLIENT\_SECRET=

GOOGLE\_REDIRECT\_URI=

## Accounts

- **GitHub / Supabase / Vercel** → `op.shirley@gmail.com`  
- **Google Cloud (OAuth \+ Calendar API)** → `shirley.pazz@gmail.com` (the calendar the app writes to)  
- **OpenAI API** → existing account with credits

## Logged decisions

- Stack \= Next.js PWA \+ Supabase \+ Vercel \+ **OpenAI** \+ Google Calendar.  
- Triage provider is isolated in `lib/triage` so it can be swapped.  
- Appointments live in Google Calendar; tasks/notes/projects/collections in the app's Postgres.  
- Capture only through the app (quick-add \+ share target). No WhatsApp.  
- Access on phone and laptop (PWA, synced state).  
- Task statuses: `open` / `done`; `overdue` derived when a task has a deadline that passed.  
- "Read/watch later" content defaults to `note`, promotable to `task`.  
- Project auto-completes when all its tasks are done; unfinished wishlists are archived, not completed.  
- Dashboard: Day/Week/Month calendar; undated tasks live in an always-visible "Anytime/Backlog" panel.


<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
