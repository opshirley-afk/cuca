import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/lib/supabase/actions";
import { createItem } from "@/lib/items/actions";
import { listItems } from "@/lib/items/queries";
import { ClarifyItemForm } from "@/components/ClarifyItemForm";

const TRIAGE_LABELS: Record<string, string> = {
  captured: "capturado",
  triaged: "triado",
  needs_clarification: "a esclarecer",
};

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Belt and suspenders: the proxy already redirects unauthenticated
  // requests to /login, but Server Components must not rely on that alone.
  if (!user) {
    redirect("/login");
  }

  const items = await listItems(supabase);
  const needsClarification = items.filter((item) => item.triage_state === "needs_clarification");
  const resolvedItems = items.filter((item) => item.triage_state !== "needs_clarification");

  return (
    <div className="flex flex-1 justify-center bg-zinc-50 px-6 py-10 font-sans dark:bg-black">
      <main className="flex w-full max-w-md flex-col gap-6">
        <header className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-black dark:text-zinc-50">
              Segundo Cérebro
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{user.email}</p>
          </div>
          <form action={signOut}>
            <button
              type="submit"
              className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              Sair
            </button>
          </form>
        </header>

        <form action={createItem} className="flex gap-2">
          <input
            type="text"
            name="text"
            placeholder="O que você quer guardar?"
            required
            className="flex-1 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-black outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
          />
          <button
            type="submit"
            className="rounded-md bg-black px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-black dark:hover:bg-zinc-200"
          >
            Adicionar
          </button>
        </form>

        {needsClarification.length > 0 && (
          <section className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-black dark:text-zinc-50">
              Para esclarecer
            </h2>
            <ul className="flex flex-col gap-2">
              {needsClarification.map((item) => (
                <ClarifyItemForm key={item.id} item={item} />
              ))}
            </ul>
          </section>
        )}

        {resolvedItems.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-500">
            Nada capturado ainda.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {resolvedItems.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-black dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-50"
              >
                <span>{item.title}</span>
                <span className="flex flex-wrap items-center gap-1">
                  {item.areas.map((area) => (
                    <span
                      key={area}
                      className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                    >
                      {area}
                    </span>
                  ))}
                  <span className="shrink-0 text-xs text-zinc-400 dark:text-zinc-500">
                    {TRIAGE_LABELS[item.triage_state] ?? item.triage_state}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
