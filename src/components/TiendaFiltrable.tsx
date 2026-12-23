"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ProductGrid from "@/components/ProductGrid";
import { PRODUCTOS_BOCETO, type Producto } from "@/lib/productos";

function pillClass(activo: boolean) {
  return activo
    ? "bg-black text-white shadow-sm dark:bg-white dark:text-black"
    : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-white/10 dark:text-white dark:hover:bg-white/20";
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
  // En celular los filtros van en un desplegable; en computador siguen
  // como botones en una fila.
  const [menuAbierto, setMenuAbierto] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Cierra el desplegable al tocar fuera o con Escape.
  useEffect(() => {
    if (!menuAbierto) return;
    function alTocarFuera(e: MouseEvent | TouchEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuAbierto(false);
    }
    function alPresionar(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuAbierto(false);
    }
    document.addEventListener("mousedown", alTocarFuera);
    document.addEventListener("touchstart", alTocarFuera);
    document.addEventListener("keydown", alPresionar);
    return () => {
      document.removeEventListener("mousedown", alTocarFuera);
      document.removeEventListener("touchstart", alTocarFuera);
      document.removeEventListener("keydown", alPresionar);
    };
  }, [menuAbierto]);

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

  const opciones: { valor: string | null; label: string }[] = [
    { valor: null, label: "Ver todo" },
    ...(hayOfertas ? [{ valor: "ofertas", label: "¡Ofertas!" }] : []),
    ...categorias.map((c) => ({ valor: c, label: c })),
  ];
  const opcionActual = opciones.find((o) => o.valor === filtroActivo) ?? opciones[0];

  function alternarBusqueda() {
    if (busquedaAbierta) setBusqueda("");
    setBusquedaAbierta((v) => !v);
  }

  const botonBusqueda = (
    <button
      type="button"
      onClick={alternarBusqueda}
      aria-label="Buscar"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-700 transition-colors hover:bg-zinc-200 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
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
  );

  return (
    <div>
      {/* Celular: desplegable con los filtros + búsqueda */}
      <div className="sm:hidden">
        <div className="flex items-center gap-2.5">
          <div ref={menuRef} className="relative flex-1">
            <button
              type="button"
              onClick={() => setMenuAbierto((v) => !v)}
              aria-haspopup="listbox"
              aria-expanded={menuAbierto}
              aria-label={`Filtrar productos: ${opcionActual.label}`}
              className="flex h-10 w-full items-center justify-between gap-2 rounded-full bg-black px-5 text-sm font-semibold text-white shadow-sm dark:bg-white dark:text-black"
            >
              <span className="flex items-center gap-1.5 truncate">
                {opcionActual.valor === "ofertas" && <IconoOferta />}
                {opcionActual.label}
              </span>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className={`h-4 w-4 shrink-0 transition-transform duration-200 ${menuAbierto ? "rotate-180" : ""}`}
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            {menuAbierto && (
              <ul
                role="listbox"
                aria-label="Categorías"
                className="absolute left-0 right-0 top-12 z-20 overflow-hidden rounded-2xl border border-zinc-200 bg-white py-1.5 shadow-lg dark:border-white/10 dark:bg-zinc-900"
              >
                {opciones.map((o) => {
                  const activo = o.valor === filtroActivo;
                  return (
                    <li key={o.label} role="option" aria-selected={activo}>
                      <button
                        type="button"
                        onClick={() => {
                          setFiltro(o.valor);
                          setMenuAbierto(false);
                        }}
                        className={`flex w-full items-center justify-between px-5 py-3 text-left text-sm ${
                          activo
                            ? "font-semibold text-black dark:text-white"
                            : "text-zinc-700 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-white/5"
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          {o.valor === "ofertas" && <IconoOferta />}
                          {o.label}
                        </span>
                        {activo && (
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2.5}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                            className="h-4 w-4"
                          >
                            <path d="M5 12.5l4.5 4.5L19 7.5" />
                          </svg>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          {botonBusqueda}
        </div>
        {busquedaAbierta && (
          <input
            autoFocus
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar productos..."
            className="mt-2.5 h-10 w-full rounded-full bg-zinc-100 px-4 text-sm outline-none dark:bg-white/10"
          />
        )}
      </div>

      {/* Computador: los filtros como botones en una fila (igual que antes) */}
      <div className="hidden items-center gap-2.5 sm:flex sm:flex-nowrap sm:overflow-x-auto sm:pb-2">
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
              className="h-10 w-40 rounded-full bg-zinc-100 px-4 text-sm outline-none dark:bg-white/10 sm:w-56"
            />
          )}
          {botonBusqueda}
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
