import { TYPE_CATALOG, AREA_CATALOG } from "@/lib/triage";
import { resolveItem } from "@/lib/items/actions";
import type { Item } from "@/lib/items/types";

// One card per needs_clarification item: shows the model's guessed type/areas
// pre-selected, and lets the user confirm as-is or override before it leaves
// the limbo (US-05 scenario 3). Plain server-rendered form -- no client JS.
export function ClarifyItemForm({ item }: { item: Item }) {
  return (
    <li className="flex flex-col gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm dark:border-amber-800 dark:bg-amber-950">
      <span className="font-medium text-black dark:text-zinc-50">{item.title}</span>

      <form action={resolveItem} className="flex flex-col gap-2">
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

        <button
          type="submit"
          className="self-start rounded-md bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-black dark:hover:bg-zinc-200"
        >
          Confirmar
        </button>
      </form>
    </li>
  );
}
