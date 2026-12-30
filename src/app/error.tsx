"use client";

import Link from "next/link";

// Página que se muestra si algo falla al cargar una página (por ejemplo,
// si la base de datos no responde). Reemplaza el error genérico de Next.
export default function PaginaError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="tienda flex min-h-screen flex-col items-center justify-center gap-5 bg-negro! px-6 text-center text-hueso">
      <h1 className="titulo max-w-[14ch] text-4xl sm:text-7xl">Algo salió mal</h1>
      <p className="max-w-[46ch] text-lg text-hueso">
        No pudimos cargar esta página. Intenta de nuevo en unos segundos. Si el problema sigue,
        escríbenos a ventastamehouse@gmail.com.
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="boton boton-principal">
          Intentar de nuevo
        </button>
        <Link href="/" className="boton boton-linea">
          Ir a la tienda
        </Link>
      </div>
    </div>
  );
}
