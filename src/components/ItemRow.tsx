import { TYPE_CATALOG, AREA_CATALOG } from "@/lib/triage";
import { formatDueAt } from "@/lib/datetime";
import { resolveItem, deleteItem } from "@/lib/items/actions";
import type { Item } from "@/lib/items/types";

const TRIAGE_LABELS: Record<string, string> = {
  captured: "capturado",
  triaged: "triado",
  needs_clarification: "a esclarecer",
};

// One row per item, in any triage_state. Type badge + area chips always
// show; the edit form (same select/checkboxes for every state) lives in a
// <details> disclosure -- no client JS needed. needs_clarification starts
// expanded with an amber accent (it wants input); everything else starts
// collapsed and neutral, but is edited through the exact same form.
export function ItemRow({ item }: { item: Item }) {
  const needsClarification = item.triage_state === "needs_clarification";
  const typeLabel = TYPE_CATALOG.find((t) => t.code === item.type)?.label ?? item.type;
  const dueAtLabel = formatDueAt(item.due_at, item.all_day);

  return (
    <li
      className={
        needsClarification
          ? "rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm dark:border-amber-800 dark:bg-amber-950"
          : "rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
      }
    >
      <details open={needsClarification}>
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 text-black dark:text-zinc-50">
          <span className="font-medium">{item.title}</span>
          <span className="flex flex-wrap items-center gap-1">
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
              {typeLabel}
            </span>
            {item.areas.map((area) => (
              <span
                key={area}
                className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
              >
                {area}
              </span>
            ))}
            {dueAtLabel && (
              <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                📅 {dueAtLabel}
              </span>
            )}
            <span className="shrink-0 text-xs text-zinc-400 dark:text-zinc-500">
              {TRIAGE_LABELS[item.triage_state] ?? item.triage_state}
            </span>
          </span>
        </summary>

        <form action={resolveItem} className="mt-2 flex flex-col gap-2">
          <input type="hidden" name="id" value={item.id} />

          <label className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
            Tipo
            <select
              name="type"
              defaultValue={item.type}
              className="rounded border border-zinc-300 bg-white px-2 py-1 text-sm text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
            >
              {TYPE_CATALOG.map((t) => (
                <option key={t.code} value={t.code}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>

          <fieldset className="flex flex-wrap gap-2">
            {AREA_CATALOG.map((a) => (
              <label
                key={a.label}
                className="flex items-center gap-1 text-xs text-zinc-600 dark:text-zinc-400"
              >
                <input
                  type="checkbox"
                  name="areas"
                  value={a.label}
                  defaultChecked={item.areas.includes(a.label)}
                />
                {a.label}
              </label>
            ))}
          </fieldset>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="self-start rounded-md bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-black dark:hover:bg-zinc-200"
            >
              Confirmar
            </button>
            <button
              type="submit"
              formAction={deleteItem}
              className="self-start text-xs font-medium text-red-600 hover:underline dark:text-red-400"
            >
              Excluir
            </button>
          </div>
        </form>
      </details>
    </li>
  );
}
