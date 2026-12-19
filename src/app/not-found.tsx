import Link from "next/link";

// Página que se muestra cuando la dirección no existe.
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-white px-6 text-center text-black">
      <p className="text-sm font-semibold uppercase tracking-[0.3em] text-black/40">Error 404</p>
      <h1 className="text-2xl font-bold">No encontramos esta página</h1>
      <p className="max-w-sm text-sm text-black/60">
        Puede que el link esté mal escrito o que el producto ya no esté disponible.
      </p>
      <Link
        href="/"
        className="mt-2 flex h-12 items-center justify-center rounded-md bg-black px-8 text-sm font-semibold uppercase tracking-widest text-white transition-colors hover:bg-black/80"
      >
        Ir a la tienda
      </Link>
    </div>
  );
}
