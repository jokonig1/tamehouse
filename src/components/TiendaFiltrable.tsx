"use client";

import { useMemo, useState } from "react";
import ProductGrid from "@/components/ProductGrid";
import { PRODUCTOS_BOCETO, type Producto } from "@/lib/productos";

function pillClass(activo: boolean) {
  return activo
    ? "bg-green-600 text-white shadow-[0_0_24px_rgba(34,197,94,0.45)]"
    : "bg-white/5 text-white/80 ring-1 ring-white/10 hover:bg-white/10 hover:text-white";
}

function IconoOferta() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M20.5 12.5 12 21l-9-9L11.5 3.5H19a1.5 1.5 0 0 1 1.5 1.5v7.5Z" />
      <circle cx="15.5" cy="8.5" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function TiendaFiltrable({ productos }: { productos: Producto[] }) {
  const lista = productos.length > 0 ? productos : PRODUCTOS_BOCETO;

  const categorias = useMemo(
    () =>
      Array.from(
        new Set(lista.map((p) => p.categoria).filter((c): c is string => !!c))
      ).sort(),
    [lista]
  );

  const [filtro, setFiltro] = useState<string | null>(null);
  const [busquedaAbierta, setBusquedaAbierta] = useState(false);
  const [busqueda, setBusqueda] = useState("");

  // El filtro "¡Ofertas!" solo aparece si hay algún producto con oferta
  // vigente. Si la última oferta vence con el filtro puesto, se muestra todo.
  const hayOfertas = lista.some((p) => p.precioOferta !== null);
  const filtroActivo = filtro === "ofertas" && !hayOfertas ? null : filtro;

  const filtrados = lista.filter((p) => {
    const coincideFiltro =
      !filtroActivo ||
      (filtroActivo === "ofertas" ? p.precioOferta !== null : p.categoria === filtroActivo);
    const coincideBusqueda =
      !busqueda || p.nombre.toLowerCase().includes(busqueda.toLowerCase());
    return coincideFiltro && coincideBusqueda;
  });

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2.5 sm:-mx-6 sm:-mb-3 sm:-mt-5 sm:flex-nowrap sm:overflow-x-auto sm:px-6 sm:py-5">
        <button
          type="button"
          onClick={() => setFiltro(null)}
          className={`h-10 shrink-0 rounded-full px-5 text-sm font-semibold transition-all duration-200 ${pillClass(filtroActivo === null)}`}
        >
          Ver todo
        </button>

        {hayOfertas && (
          <button
            type="button"
            onClick={() => setFiltro("ofertas")}
            className={`flex h-10 shrink-0 items-center gap-1.5 rounded-full px-5 text-sm font-semibold transition-all duration-200 ${pillClass(filtroActivo === "ofertas")}`}
          >
            <IconoOferta />
            ¡Ofertas!
          </button>
        )}

        {categorias.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setFiltro(c)}
            className={`h-10 shrink-0 rounded-full px-5 text-sm font-semibold transition-all duration-200 ${pillClass(filtroActivo === c)}`}
          >
            {c}
          </button>
        ))}

        <div className="flex shrink-0 items-center gap-2">
          {busquedaAbierta && (
            <input
              autoFocus
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar productos..."
              className="h-10 w-40 rounded-full bg-white/10 px-4 text-sm text-white outline-none ring-1 ring-white/10 placeholder:text-white/40 focus:ring-green-500/60 sm:w-56"
            />
          )}
          <button
            type="button"
            onClick={() => {
              if (busquedaAbierta) setBusqueda("");
              setBusquedaAbierta((v) => !v);
            }}
            aria-label="Buscar"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/5 text-white ring-1 ring-white/10 transition-colors hover:bg-white/10"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              className="h-4 w-4"
            >
              <circle cx="11" cy="11" r="7" />
              <path strokeLinecap="round" d="m20 20-3.5-3.5" />
            </svg>
          </button>
        </div>
      </div>

      <div className="mt-6">
        <ProductGrid
          productos={filtrados}
          mensajeVacio="No encontramos productos con ese filtro."
        />
      </div>
    </div>
  );
}
