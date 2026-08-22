# PRD — Second Brain (Segundo Cérebro)

> Personal app for capturing, auto-triaging, and retrieving notes. Build document (MVP \+ phased roadmap). Authors: Shirley \+ Claude, to build with Claude Code. Version 1.1 · Product UI language: Portuguese (BR). Area names are shown in Portuguese; code identifiers are English.

---

## 1\. Overview

A single system where Shirley throws in **anything she wants to keep** — in any format (link, screenshot, audio, text, social post) and from any device — and the app **decides on its own what to do with it**: whether it becomes an appointment on the calendar, a task on the checklist, a searchable note, or joins a theme she is still maturing. The goal is to end the mess of scattering information across \~8 different places and never finding it again.

The heart of the product is **not storage** (Google Keep already does that) — it is **frictionless capture \+ automatic organization \+ trustworthy retrieval**. These are the three things that make a "second brain" work, and the three where her current tools fail.

---

## 2\. Persona & Problem

### Persona

**Shirley** — Product Manager, captures information all day on phone and laptop. Currently not working, actively deciding on a career direction. Consumes and saves a lot of content (3,000+ saved Instagram posts alone).

### Formats she captures

Instagram/TikTok post · screenshot · audio · link (Substack, article, YouTube) · loose idea/text.

### Current state (the pain, with evidence)

Today she "saves" in scattered ways with no system: messages herself on WhatsApp (text/audio), favorites/likes on Instagram, saves to Keep, writes in Obsidian, Windows sticky notes, sends to herself on Slack (work), creates events/tasks for herself on the calendar.

Consequences:

- **She can't find things.** With 3k+ saved posts and no categorization, "I find nothing."  
- **Manual categorization is too expensive** — at capture time (mid-scroll) nobody wants to stop and tag. So she doesn't tag, and search fails.  
- **Fragmentation is self-reinforcing.** No tool is "the place," so none is trustworthy, so she improvises and scatters more.

### Why Keep (and similar) don't solve it

Keep delivers **storage** but fails at: (1) capture — it isn't at the moment/surface where she captures; (2) organization — a flat wall that mixes task, idea, and appointment; (3) retrieval — without automatic tagging, search never earns trust. Storage was never the bottleneck.

---

## 3\. Vision & Hypothesis

**Vision:** a single dumb capture funnel \+ an engine that classifies and groups automatically \+ a single dashboard where everything is retrievable.

**Hypothesis:** We believe that **capturing in a single effortless place and letting the AI classify (type \+ theme) and group automatically** will make Shirley **stop scattering information and find what she saved again**, because it removes organization work from the moment of capture and makes retrieval trustworthy. We'll know it worked when **she consolidates capture into one place and the "I found what I was looking for" rate is high**.

---

## 4\. Design Principles (guardrails)

These win scope arguments. Every product decision must respect them.

1. **Capture is dumb; organization is automatic.** Never require the user to classify at capture time. Categorizing is the machine's job.  
2. **Fewer types \= less friction.** Resist type proliferation. Every new type is one more decision. (We reached 5 after stress-testing the model — that's the ceiling, not the floor.)  
3. **Never misclassify silently.** An honest limbo ("needs clarification") beats a hidden wrong guess. Silent errors destroy trust, and without trust she scatters again.  
4. **Trustworthy retrieval is the product.** If she doesn't trust she'll find it, the system failed — no matter how well it stored it.  
5. **Terse capture is the norm.** She throws in 2 words. The system relies on context/history to infer and on quick questions when unsure — not on her writing well.

---

## 5\. Object Model (product core)

Each item has **two independent axes**: a **TYPE** (defines behavior/destination) and one or more **AREAS** (defines the theme / how she finds it). They are orthogonal: type \= what the app does with the item; area \= what it's about.

### 5.1 Types (5) — `code` (Portuguese label)

| Type | Definition | Destination / behavior | Key properties |
| :---- | :---- | :---- | :---- |
| **`appointment`** (Compromisso) | Happens at a specific **date \+ time** | **Always created in Google Calendar** (source of truth); shown in dashboard | date/time, location, `google_event_id` |
| **`task`** (Tarefa) | Action you **execute and complete**; no fixed hour | Checklist | `status` open/done (**overdue** derived), deadline (opt.), recurrence (habit), priority, **payload** |
| **`note`** (Nota) | Reference to **consult/keep**; no action | Acervo (searchable) | content, source/link, format (text/link/image/audio) |
| **`project`** (Projeto) | Group of **tasks** under a theme, to **execute** | Grouped checklist \+ progress | deadline (opt.), reminders, **auto-completes when all tasks done**, **required next step**, members \= tasks |
| **`collection`** (Coleção) | Group of **ideas/fragments** under a theme, to **decide/mature** | Idea board | deadline (opt.), reminders, members \= ideas, goal \= a decision |

**Type rules:**

- **Appointment vs Task:** it's an `appointment` **only if it has date AND time** (it happens at a moment). A task with only a deadline stays a `task` (deadline \= when it's *due*, not when it *happens*).  
- **Task vs Note:** is there an action to perform → `task`; only to keep/consult → `note`. **Content to read/watch/listen defaults to `note`**, and can be **promoted to a `task`** in one tap if she wants a reminder to act on it.  
- **Project vs Collection:** members are tasks-to-do → `project`; members are ideas-to-decide → `collection`.  
- **Note vs Collection:** a standalone reference → `note`; a theme accumulating fragments to mature → `collection`.  
- **`project` absorbs wishlist/backlog** (grocery list, courses to take): a project with no deadline and no obligation to finish everything. Deadline and completion are optional — they don't define the type. *Don't create a 6th type for this.*  
- **Recurrence is a property of `task`** (habits: "practice English", "walk Pepe"), not a type.  
- **Payload:** a task can carry an artifact (e.g. a drafted message). Title \= the action; payload \= the content.

**Completion semantics (this clarifies the old "complete everything"):**

- A **task** is `open` or `done`. **overdue** is *derived*: a task that is `open` and whose deadline has passed. (Not a status you set by hand.)  
- A **project** shows progress **X/N tasks done** and **auto-completes (`status='done'`) when all its tasks are done**. Wishlist-style projects she doesn't intend to finish are retired via **archive**, not completion — so they don't nag at 90%.

**"Next step" (concrete definition):** the **next open task to act on** in a project — in practice the top `open` task. A project with **zero open tasks** is flagged **"no next step"** (stalled) so it never dies silently. On project creation, the app **suggests** this first task and she accepts in one tap.

### 5.2 Areas (14) — the thematic axis

Each item gets **1 to 2 areas**. Area is a property **of the item** (defaults from its container, but can be overridden per item). Labels are Portuguese:

1. **Estudos Pessoais** — learning for interest/hobby, unrelated to work.  
2. **Desenvolvimento Profissional** — courses, skills, certifications in her field.  
3. **Vida no Trabalho** — the current job day-to-day (deliverables, meetings, colleagues).  
4. **Carreira** — trajectory: hiring processes, interviews, openings, evaluations, promotion, positioning (LinkedIn), networking.  
5. **Negócios & Projetos** — business ideas, entrepreneurship, own side projects.  
6. **Financeiro** — money, investments, debt, budget, big purchase decisions.  
7. **Saúde Física** — body, exercise, exams, doctors, food, sleep.  
8. **Cuidados Pessoais** — non-medical aesthetics and self-care (salon, skincare, clothes).  
9. **Saúde Mental** — therapy, emotions, self-knowledge, anxiety, meditation.  
10. **Família & Relacionamentos** — family, friends, social life, partner.  
11. **Casa & Rotina** — chores, maintenance, groceries/shopping, pets in the routine.  
12. **Criação & Produção** — what she produces (writing, content, scripts).  
13. **Cultura & Referências** — what she wants to consume/keep (books, films, posts, inspiration).  
14. **Metas & Visão** — **cross-cutting**: annual goals, life objectives, reviews. **Never alone** — always accompanies another area.

**Boundary rules (the most common confusions):**

- Selection/evaluation/interview → **Carreira** · doing the current job → **Vida no Trabalho** · learning the field's skill → **Desenvolvimento Profissional**.  
- For an own business → **Negócios & Projetos** · for an employer → Vida no Trabalho/Carreira.  
- Body/medical → **Saúde Física** · non-medical aesthetics → **Cuidados Pessoais** · emotional → **Saúde Mental**.  
- Structured study → Estudos Pessoais/Desenvolvimento Profissional · loose reference to consume → **Cultura & Referências**.  
- **Intent rule:** the same thing changes area based on intent. *"Crack the PM Interview"* alone \= Desenvolvimento Profissional; "for Wednesday's interview" \= **Carreira \+ Desenvolvimento Profissional**.

### 5.3 Relations between items

The model is **not of loose items** — items connect. Relation kinds (`code`):

- **`belongs_to`** — task → project; idea → collection.  
- **`supports`** — note → project/collection (supporting reference).  
- **`links_to`** — project → appointment (e.g. prep points to the interview).  
- **`graduates_to`** — collection → project (when a deliberation becomes a decision, offer "turn into a project").  
- **`nests`** — collection ⊃ project ⊃ tasks (portfolio: "my apps to build" contains the "notes app" project).  
- **`precedes`** — sequencing between tasks ("do X before Y").

### 5.4 Item states (two orthogonal axes)

- **`triage_state`**: `captured` → `triaged` → (`needs_clarification` when the engine wasn't confident).  
- **`status`** (completion, for task/project): `open` / `done`; **overdue** derived for tasks; `archived_at` retires items.

---

## 6\. Main Flows

### 6.1 Capture (input)

One mental rule: "when I want to keep something, I throw it into Second Brain." Capture always happens **through the app** (no WhatsApp capture). Channels:

- **Quick-add in the app** — a single field: text, paste link, photo, audio. Works on phone and laptop.  
- **Share target on the phone** — the app registers in the Android/iOS "share" menu, so she can send an Instagram/TikTok post, a link, or a screenshot straight to Second Brain without leaving the source app.  
- *(A dedicated email address is optional/legacy — only if the share target misses a case.)*

### 6.2 Triage Engine (the core)

For each capture, the engine (LLM \+ rules):

1. **Decomposes** — one capture can contain N items. It detects multiple actions in a dump ("block Cayena, add Caju, career break") and splits them, showing the split for confirmation.  
2. **Classifies** each item: **type** \+ **1–2 areas**, using content **\+ captured intent/context**.  
3. **Groups** — fragments cluster into **existing themes** (projects/collections). It recognizes that "concursos" belongs to the existing "career alternatives" theme.  
4. **Reconciles themes** — detects overlap and **does not duplicate** a theme silently ("other income sources" ≈ "career alternatives" → asks if same/sub/new).  
5. **Sequences** — captures order/dependency ("before/after") between tasks.  
6. **Routes** — appointment→Calendar, task→Checklist, note→Acervo, members→Project/Collection.

### 6.3 Active disambiguation — "needs clarification"

When confidence is low (in **type** and/or **theme/area** — both levels can be uncertain), the item is **not guessed**. The app asks with:

1. the **most likely existing options**, ranked by similarity to what she already has;  
2. an option to **create a new theme/type** right there;  
3. resolution in **one tap** in most cases.

### 6.4 Anti-inertia — "next step"

Every **project** must have a defined **next step**. On creation the app **suggests the first task** (based on the theme) and she accepts in one tap or edits. A project with no open task → flagged "no next step" and nudged. (GTD's *next action*.)

### 6.5 Retrieval (the single dashboard)

One place, with a **consolidated view of appointments (Google Calendar) and tasks (app store)** side by side:

- **Calendar with Day / Week / Month views.** Appointments (always date+time) and **tasks that have a deadline** show on their date.  
- **"Anytime / Backlog" panel** next to the calendar for **tasks without a deadline** — grouped by project/area, always visible so nothing gets lost. Drag one onto a day to schedule it.  
- **Collections** — themes in deliberation (idea boards).  
- **Acervo (notes)** — search by **exact term**, by **vague theme**, or by **area** (chips), regardless of the original format.  
- The **area filter** cuts across checklist, collections, and acervo.

---

## 7\. Canonical example (model test case)

The **Nubank interview prep** graph exercises the whole model and must be supported end to end:

- **Appointment** — PM Interview · Nubank · Wednesday · with Rafael Rodríguez.  
- **Project** "Nubank interview prep" (Carreira) — *links\_to* the Appointment; deadline \= before Wednesday; members: review intro, review cases (iFood/Caju/Hubii with STAR), explain iFood AI, explain Caju AI plan, practice behavioral questions, prepare questions about Nubank, send message to Mairo and Vitor (*with payload*: draft).  
- **Support notes** *support* the project: *Crack the PM Interview*, *STAR method* (both Carreira \+ Desenvolvimento Profissional).

Relations demonstrated: belongs\_to, links\_to, supports. A project with deadline, progress, and a next step.

---

## 8\. Success Metrics

**Primary:** **Retrieval rate** — % of searches/lookups where she finds what she was after. (Behavioral proxy: she stops opening the other apps to save.)

**Secondary:**

- Steps/time to capture an item (lower is better).  
- % of items triaged correctly without manual correction.  
- Number of abandoned capture tools (consolidation).  
- % of items stuck in "needs clarification" (lower \= the engine gets it right more on its own).

**Trade-off to watch:** how often the AI misclassifies with high confidence (silent error) — should be \~zero.

---

## 9\. Scope by Phase

### Phase 1 — MVP (the minimum that delivers the hypothesis)

**In scope:**

- Native capture in the app (text, link, image, audio) \+ **share target on phone**. No WhatsApp.  
- The **5 types** and **14 areas**.  
- **AI triage**: classify type \+ area(s); **decompose** dumps; **active disambiguation** ("needs clarification") with suggestions.  
- **Containers**: Project and Collection with members; **belongs\_to** and **supports** relations.  
- **Task statuses** open/done (+ overdue derived); **note → task** promotion.  
- **Project auto-completion** when all tasks done; **suggested next step** on project creation.  
- **Single dashboard**: Day/Week/Month calendar (appointments \+ dated tasks) \+ "Anytime/Backlog" panel (undated tasks) \+ Collections \+ Acervo; search by **term** and by **area**.  
- **Appointments always created in Google Calendar** (source of truth) and read back for the agenda.  
- **Tasks in the app's own store**, with a **consolidated appointments \+ tasks view**.  
- Access on **phone and laptop** (synced state).

**Out of scope (MVP):** OCR/transcription, advanced auto-grouping, sequencing, graduation/nesting, Instagram integration, semantic search. (WhatsApp is dropped from the product — capture is always in-app.)

### Phase 2 — Grouping intelligence & richer capture

- **Advanced auto-grouping** (clustering fragments into themes) \+ **theme reconciliation**.  
- **Sequencing** (precedes), **graduation** collection→project, **nesting** of containers.  
- **Recurrence/habits** on tasks.  
- **OCR of screenshots** \+ **audio transcription** (today's limitation: stored with a link, no deep reading).  
- Rich payloads.

### Phase 3 — Scale & integrations

- **Instagram integration** — import and classify the 3k+ saved posts (the original dream).  
- **Semantic search** ("everything related to X" even without the exact term).  
- **Reviews/insights** — resurface open deliberations and goals (Metas & Visão) periodically.  
- **Native mobile app** and multi-device polish.

---

## 10\. Story Map

EPIC 1: Capture without friction

  Journey 1.1: Throw something into the system

    \[Must\] US-01 Capture item in the app (text/link/image/audio)

    \[Must\] US-02 Capture from phone via "share" (share target)

EPIC 2: Let the AI organize

  Journey 2.1: Automatic triage

    \[Must\] US-03 Classify item into type \+ area(s)

    \[Must\] US-04 Decompose a dump into several items

    \[Should\] US-10 Group fragments into existing themes

  Journey 2.2: Resolve what the AI doesn't know

    \[Must\] US-05 Clarify an ambiguous item with suggested options

    \[Should\] US-11 Reconcile an overlapping theme

EPIC 3: Work with projects and collections

  Journey 3.1: Execute

    \[Must\] US-06 See, complete, and track tasks of a Project (auto-complete \+ next step)

    \[Should\] US-07 Get a suggested first step when creating a Project

    \[Should\] US-16 Promote a note to a task

  Journey 3.2: Mature decisions

    \[Should\] US-12 Gather ideas in a Collection and decide

    \[Could\] US-13 Graduate a Collection into a Project

EPIC 4: Find everything in one place

  Journey 4.1: Consult

    \[Must\] US-08 Single dashboard (Day/Week/Month \+ Anytime backlog \+ Collections \+ Acervo)

    \[Must\] US-09 Search the acervo by term and by area

  Journey 4.2: Integrated agenda

    \[Must\] US-14 Appointment syncs to Google Calendar

Total: 15 stories · Must Have: 9 · Should Have: 5 · Could Have: 1\.

---

## 11\. User Stories (INVEST \+ Gherkin)

---

**US-01 — Capture an item in the app** **Epic:** Capture without friction | **Priority:** Must Have

As Shirley / I want a single field where I throw text, link, photo, or audio / So I can record something without deciding anything on the spot.

## Scenario 1 — Text/link capture: Given I'm in the app / When I paste a link and submit / Then an item is created with state "captured" and enters the triage queue. Scenario 2 — Media capture: Given I attach a photo or audio / When I submit / Then an item is created storing the file and the correct format (image/audio).

**US-02 — Capture from phone via "share"** **Epic:** Capture without friction | **Priority:** Must Have

As Shirley / I want the app to appear in the phone's "share" menu / So I can send an Instagram/TikTok post, a link, or a screenshot straight to Second Brain without leaving the app I'm in.

## Scenario 1 — Share target: Given I'm in an app (Instagram, browser, gallery) / When I use "share" and pick Second Brain / Then an item is created with state "captured" and the correct content/link. Scenario 2 — Multi-device: Given I captured something on the phone / When I open the app on the laptop / Then the item appears there (same synced state).

**US-03 — Classify item into type \+ area(s)** **Epic:** Let the AI organize | **Priority:** Must Have

As Shirley / I want the AI to decide if it's appointment/task/note/project/collection and the area(s) / So I don't have to organize manually.

## Scenario 1 — Confident classification: Given a captured item / When the AI is confident / Then it sets 1 type and 1–2 areas and routes it to the destination (Calendar/Checklist/Acervo/Container). Scenario 2 — Intent changes the area: Given an item with intent context ("for Wednesday's interview") / When it classifies / Then the area reflects the intent (Carreira), not just the object.

**US-04 — Decompose a dump into several items** **Epic:** Let the AI organize | **Priority:** Must Have

As Shirley / I want a capture with several things to become several items / So I don't get one giant unreadable task.

## Scenario 1 — Multiple actions: Given text with 3 distinct actions / When the AI processes it / Then it proposes 3 separate items and asks me to confirm the split. Scenario 2 — Single item: Given text with one idea / When it processes / Then it keeps a single item.

**US-05 — Clarify an ambiguous item with suggested options** **Epic:** Let the AI organize | **Priority:** Must Have

As Shirley / I want the AI, when unsure, to ask me with likely options / So nothing is ever classified wrong silently.

## Scenario 1 — Uncertain theme: Given a fragment with no clear theme / When the AI has low confidence / Then the item goes to "needs clarification" and shows the most likely existing themes \+ an option to create new. Scenario 2 — Uncertain type: Given an item whose type is ambiguous / When it processes / Then it asks me the type with the most likely readings (e.g. project vs note vs task). Scenario 3 — Fast resolution: Given an item in "needs clarification" / When I tap a suggestion / Then the item is routed and leaves the limbo.

**US-06 — See, complete, and track tasks of a Project** **Epic:** Work with projects and collections | **Priority:** Must Have

As Shirley / I want to see a Project's tasks, complete them, and see it finish / So I can track an effort to the end.

## Scenario 1 — Progress: Given a Project with N tasks / When I complete one / Then progress (X/N) updates. Scenario 2 — Auto-completion: Given a Project whose tasks are all done / When the last one is completed / Then the Project's status becomes "done" automatically. Scenario 3 — No next step: Given a Project with zero open tasks that isn't done / When I view it / Then it's flagged "no next step". Scenario 4 — Overdue task: Given a task with a passed deadline still open / When I view the checklist / Then it's shown as "overdue".

**US-07 — Suggested first step on Project creation** **Epic:** Work with projects and collections | **Priority:** Should Have

As Shirley / I want the app to suggest the first task when a Project is born / So I beat inertia and start.

## Scenario 1 — Suggestion accepted: Given a newly created Project / When it's born / Then the app proposes a "first step" and I accept it in one tap.

**US-16 — Promote a note to a task** **Epic:** Work with projects and collections | **Priority:** Should Have

As Shirley / I want to turn a "read/watch later" note into a task / So I get a reminder to actually consume it.

## Scenario 1 — Promote: Given a note (e.g. a saved article) / When I choose "turn into task" / Then a task is created (optionally with a deadline) linked to the original note.

**US-08 — Single dashboard** **Epic:** Find everything in one place | **Priority:** Must Have

As Shirley / I want to see calendar, checklist, collections, and acervo on one screen / So I don't hunt across apps.

## Scenario 1 — Consolidated view: Given I open the dashboard / When it loads / Then I see Day/Week/Month calendar with appointments \+ dated tasks, an "Anytime/Backlog" panel with undated tasks, plus Collections and Acervo, all up to date. Scenario 2 — Area filter: Given the dashboard is open / When I select an area / Then checklist, collections, and acervo filter by that area. Scenario 3 — Schedule an undated task: Given an undated task in the Backlog / When I drag it onto a day / Then it gets that deadline and appears on the calendar.

**US-09 — Search the acervo by term and by area** **Epic:** Find everything in one place | **Priority:** Must Have

As Shirley / I want to search my notes by word or by theme/area / So I find what I saved, regardless of format.

## Scenario 1 — Exact term: Given I know the term / When I search / Then I see the notes containing the term. Scenario 2 — No result: Given a term with no match / When I search / Then I get a clear empty state (and, in Phase 3, semantic suggestions).

**US-14 — Appointment syncs to Google Calendar** **Epic:** Find everything in one place | **Priority:** Must Have

As Shirley / I want appointments to appear in my Google account / So I see them with the rest of my agenda on the phone.

## Scenario 1 — Creation: Given an item classified as an appointment / When it's triaged / Then an event is created in my Google Calendar with the details. Scenario 2 — No duplicates: Given the appointment was already created / When triage runs again / Then it doesn't create a duplicate event.

**US-10 — Group fragments into existing themes** *(Should · Phase 2\)* **US-11 — Reconcile an overlapping theme** *(Should · Phase 2\)* **US-12 — Gather ideas in a Collection and decide** *(Should · Phase 2\)* **US-13 — Graduate a Collection into a Project** *(Could · Phase 2\)* *(Gherkin detail for these at the start of Phase 2.)*

---

## 12\. Architecture notes (suggestion for building with Claude Code)

Suggestions, to decide together at kickoff:

- **Multi-device (phone \+ laptop) → hosted app with a backend and sync.** Not single-device local-first; data lives in a cloud backend and the same state shows on phone and laptop. A **PWA** (installable web app) covers both and enables the **share target** on the phone.  
- **Sources of truth (important):**  
  - **Appointments → the account's Google Calendar.** The app *always* creates/edits events there via API and *reads* from there to build the agenda. No parallel calendar. Store `google_event_id` on the item to avoid duplication.  
  - **Tasks, Notes, Projects, Collections → the app's own store** (the task tool we're building; no dependency on Todoist etc.).  
  - The **dashboard** joins the two into a **consolidated view** (Google agenda \+ app tasks).  
- **Lean data model:** `items` table (id, title, body/payload, type, areas\[\], triage\_state, status, archived\_at, source/format, due\_at, google\_event\_id, confidence, timestamps) \+ `relations` table (from\_id, to\_id, kind). Containers are `items` of a container type; members \= `belongs_to` relations. Nesting and links come for free. See `schema.sql`.  
- **Triage engine \= an LLM call** whose prompt receives: the captured text \+ the catalog of types/areas \+ existing themes/containers (to group and reconcile) \+ boundary rules. It returns decomposed items, each with type, areas, confidence, and a suggested theme. Low confidence → `needs_clarification`.  
- **"needs clarification" as a review queue** — the disambiguation UI is the differentiator; invest in it.  
- **Capture on the phone \= share target** (the app registers in the "share" menu) \+ quick-add in the app.  
- **Search (MVP):** full-text by term \+ area filter. Semantic in Phase 3\.

---

## 13\. Analytics Events

- **item\_captured:** fires on capture. Props: channel (app/share/email), format (text/link/image/audio).  
- **item\_triaged:** fires when the AI classifies. Props: type, areas, confidence, was\_decomposed (bool), n\_resulting\_items.  
- **item\_needs\_clarification:** fires when it hits limbo. Props: ambiguity\_level (type/theme/both).  
- **clarification\_resolved:** fires on resolution. Props: chose\_suggestion (bool), created\_new\_theme (bool), time\_to\_resolve.  
- **search\_run:** Props: search\_kind (term/area), had\_result (bool).  
- **item\_retrieved:** fires when she opens an item from a search (proxy for the primary metric).  
- **project\_no\_next\_step:** fires when a project has no next action.  
- **note\_promoted\_to\_task:** fires on note→task promotion.

---

## 14\. Risks & open questions

- **AI triage quality** is risk \#1 — if it errs with confidence, it breaks trust. Mitigate with a generous "needs clarification" early on and calibrate the confidence threshold with usage.  
- **Multi-device \+ Google Calendar as the source of truth for appointments** — handle phone/laptop sync, Google API limits, and offline state.  
- **Nesting** (containers within containers): define a max depth so it doesn't become endless complexity.  
- **Area per item vs per container:** default inherits from the container; confirm the override UX.  
- **Overlapping themes** ("career alternatives" vs "other income sources" vs "concursos") — reconciliation needs good UX so it doesn't frustrate.  
- **Migrating the 3k+ Instagram posts** (Phase 3): check technical feasibility of importing saved posts.

---

*End of PRD v1.1. Living document — update as the build progresses.*  
