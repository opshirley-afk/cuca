import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/lib/supabase/actions";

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

  return (
    <div className="flex flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex w-full max-w-md flex-col items-center gap-3 px-6 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Segundo Cérebro
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Você entrou como <strong>{user.email}</strong>. A captura ainda não
          foi implementada — próxima história: capturar texto → salvar →
          listar.
        </p>
        <form action={signOut}>
          <button
            type="submit"
            className="mt-2 rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
          >
            Sair
          </button>
        </form>
      </main>
    </div>
  );
}
