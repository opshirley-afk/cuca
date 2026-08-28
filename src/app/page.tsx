import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/lib/supabase/actions";
import { createItem } from "@/lib/items/actions";
import { listItems } from "@/lib/items/queries";
import { ItemRow } from "@/components/ItemRow";
import { PendingPoller } from "@/components/PendingPoller";
import { isGoogleCalendarConnected } from "@/lib/google/queries";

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
  const hasPending = items.some((item) => item.triage_state === "captured");
  const googleConnected = await isGoogleCalendarConnected(supabase, user.id);

  return (
    <div className="flex flex-1 justify-center bg-zinc-50 px-6 py-10 font-sans dark:bg-black">
      <main className="flex w-full max-w-md flex-col gap-6">
        <PendingPoller pending={hasPending} />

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

        {!googleConnected && (
          <a
            href="/api/auth/google"
            className="text-xs font-medium text-zinc-500 underline hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
          >
            Conectar Google Calendar
          </a>
        )}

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

        {items.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-500">
            Nada capturado ainda.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {items.map((item) => (
              <ItemRow key={item.id} item={item} />
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
