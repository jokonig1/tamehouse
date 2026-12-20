import Link from "next/link";

// Página que se muestra cuando la dirección no existe.
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-black px-6 text-center text-white">
      <p className="text-sm font-semibold uppercase tracking-[0.3em] text-green-500/40">Error 404</p>
      <h1 className="text-2xl font-bold">No encontramos esta página</h1>
      <p className="max-w-sm text-sm text-white/60">
        Puede que el link esté mal escrito o que el producto ya no esté disponible.
      </p>
      <Link
        href="/"
        className="mt-2 flex h-12 items-center justify-center rounded-full bg-green-500 px-8 text-sm font-bold uppercase tracking-widest text-black transition-colors hover:bg-green-400 shadow-[0_0_30px_rgba(34,197,94,0.35)]"
      >
        Ir a la tienda
      </Link>
    </div>
  );
}
