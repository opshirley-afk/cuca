export default function Home() {
  return (
    <div className="flex flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex w-full max-w-md flex-col items-center gap-3 px-6 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Segundo Cérebro
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Base do projeto pronta. A captura ainda não foi implementada —
          próxima história: capturar texto → salvar → listar.
        </p>
      </main>
    </div>
  );
}
