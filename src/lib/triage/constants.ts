import type { ItemType } from "@/lib/items/types";

// Single source of truth for the domain catalog the triage prompt and its
// response validation both rely on. Mirrors PRD-Second-Brain.md §5.1/§5.2 and
// the `type` check constraint in schema.sql. `areas` has no DB check
// constraint (it's a plain text[]), so this catalog is the only guard against
// the model returning a label outside the fixed 14 — see validate.ts.
// Do not add a 6th type or a new area without an explicit decision logged in
// CLAUDE.md.

export const TYPE_CATALOG: { code: ItemType; label: string; definition: string }[] = [
  {
    code: "appointment",
    label: "Compromisso",
    definition: "Happens at a specific date AND time (a moment). Not just a deadline.",
  },
  {
    code: "task",
    label: "Tarefa",
    definition: "An action to execute and complete; no fixed hour. May have a deadline.",
  },
  {
    code: "note",
    label: "Nota",
    definition:
      "A reference to consult/keep; no action to perform. Content to read/watch/listen defaults here.",
  },
  {
    code: "project",
    label: "Projeto",
    definition: "A group of tasks under a theme, to execute (members are tasks-to-do).",
  },
  {
    code: "collection",
    label: "Coleção",
    definition: "A group of ideas/fragments under a theme, to decide/mature (members are ideas).",
  },
];

export const AREA_CATALOG: { label: string; hint: string; crossCutting?: boolean }[] = [
  { label: "Estudos Pessoais", hint: "Learning for interest/hobby, unrelated to work." },
  {
    label: "Desenvolvimento Profissional",
    hint: "Courses, skills, certifications in her field.",
  },
  {
    label: "Vida no Trabalho",
    hint: "The current job day-to-day (deliverables, meetings, colleagues).",
  },
  {
    label: "Carreira",
    hint: "Trajectory: hiring processes, interviews, openings, evaluations, promotion, networking.",
  },
  { label: "Negócios & Projetos", hint: "Business ideas, entrepreneurship, own side projects." },
  { label: "Financeiro", hint: "Money, investments, debt, budget, big purchase decisions." },
  { label: "Saúde Física", hint: "Body, exercise, exams, doctors, food, sleep." },
  {
    label: "Cuidados Pessoais",
    hint: "Non-medical aesthetics and self-care (salon, skincare, clothes).",
  },
  { label: "Saúde Mental", hint: "Therapy, emotions, self-knowledge, anxiety, meditation." },
  { label: "Família & Relacionamentos", hint: "Family, friends, social life, partner." },
  {
    label: "Casa & Rotina",
    hint: "Chores, maintenance, groceries/shopping, pets in the routine.",
  },
  { label: "Criação & Produção", hint: "What she produces (writing, content, scripts)." },
  {
    label: "Cultura & Referências",
    hint: "What she wants to consume/keep (books, films, posts, inspiration).",
  },
  {
    label: "Metas & Visão",
    hint: "Cross-cutting: annual goals, life objectives, reviews. Never alone — always paired with another area.",
    crossCutting: true,
  },
];

export type Area = (typeof AREA_CATALOG)[number]["label"];

export const VALID_TYPES: readonly ItemType[] = TYPE_CATALOG.map((t) => t.code);
export const VALID_AREAS: readonly Area[] = AREA_CATALOG.map((a) => a.label);
export const CROSS_CUTTING_AREAS: readonly Area[] = AREA_CATALOG.filter(
  (a) => a.crossCutting,
).map((a) => a.label);

// Below this, an item is routed to needs_clarification instead of triaged,
// even when the model's type/areas guess is structurally valid.
export const CONFIDENCE_THRESHOLD = 0.7;

// User-confirmed model choice (see plan). Kept as a single named constant so
// it's easy to change/tune later without hunting through classify.ts.
export const MODEL = "gpt-5-mini";
