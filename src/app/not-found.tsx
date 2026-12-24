import Link from "next/link";

// Página que se muestra cuando la dirección no existe.
export default function NotFound() {
  return (
    <div className="tienda flex min-h-screen flex-col items-center justify-center gap-5 bg-negro! px-6 text-center text-hueso">
      <h1 className="titulo max-w-[14ch] text-4xl sm:text-7xl">No encontramos esta página</h1>
      <p className="max-w-[46ch] text-lg text-hueso">
        Puede que el link esté mal escrito o que el producto ya no esté disponible.
      </p>
      <Link
        href="/"
        className="boton boton-principal mt-2"
      >
        Ir a la tienda
      </Link>
    </div>
  );
}
