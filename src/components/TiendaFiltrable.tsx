"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ProductGrid from "@/components/ProductGrid";
import TituloAnimado from "@/components/TituloAnimado";
import type { Producto } from "@/lib/productos";

const ANCHO = "mx-auto w-full max-w-[120rem] px-4 sm:px-10";

// Orden de los filtros de categoría. Una categoría nueva que no esté en
// la lista aparece al final, en orden alfabético. Se compara sin
// mayúsculas ni tildes ("CDs" = "cds").
const ORDEN_CATEGORIAS = ["polerones", "poleras", "gorros", "accesorios", "vinilos", "cds"];

function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
}

function compararCategorias(a: string, b: string) {
  const posA = ORDEN_CATEGORIAS.indexOf(normalizar(a));
  const posB = ORDEN_CATEGORIAS.indexOf(normalizar(b));
  if (posA !== -1 && posB !== -1) return posA - posB;
  if (posA !== -1) return -1;
  if (posB !== -1) return 1;
  return a.localeCompare(b, "es");
}

function pillClass(activo: boolean) {
  return `h-11 shrink-0 rounded-full px-5 text-base lg:h-10 lg:px-4 lg:text-[0.9375rem] font-semibold transition-colors duration-150 ${
    activo ? "bg-lobo text-negro" : "text-white hover:bg-white/15"
  }`;
}

export default function TiendaFiltrable({
  productos,
  nivelTitulo = "h2",
}: {
  productos: Producto[];
  nivelTitulo?: "h1" | "h2";
}) {
  // Sin productos de ejemplo: si la base no devuelve nada, se muestra un
  // mensaje en vez de productos inventados que no se pueden comprar.
  const lista = productos;

  const categorias = useMemo(
    () =>
      Array.from(
        new Set(lista.map((p) => p.categoria).filter((c): c is string => !!c))
      ).sort(compararCategorias),
    [lista]
  );

  const [filtro, setFiltro] = useState<string | null>(null);
  const [busquedaAbierta, setBusquedaAbierta] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  // En celular los filtros van en un desplegable; en computador siguen
  // como botones en una fila.
  const [menuAbierto, setMenuAbierto] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const botonMenuRef = useRef<HTMLButtonElement>(null);

  // Cierra el desplegable al tocar fuera o con Escape.
  useEffect(() => {
    if (!menuAbierto) return;
    function alTocarFuera(e: PointerEvent) {
      if (!menuRef.current?.contains(e.target as Node)) setMenuAbierto(false);
    }
    function alPresionar(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setMenuAbierto(false);
      botonMenuRef.current?.focus();
    }
    document.addEventListener("pointerdown", alTocarFuera);
    document.addEventListener("keydown", alPresionar);
    return () => {
      document.removeEventListener("pointerdown", alTocarFuera);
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
    ...(hayOfertas ? [{ valor: "ofertas", label: "Ofertas" }] : []),
    ...categorias.map((c) => ({ valor: c, label: c })),
  ];
  const opcionActual = opciones.find((o) => o.valor === filtroActivo) ?? opciones[0];

  const titulo = busqueda
    ? "Resultados"
    : filtroActivo === "ofertas"
      ? "Ofertas"
      : (filtroActivo ?? "Tienda");

  // Con 1 a 3 resultados, el título va al lado y las tarjetas se agrandan
  // para que la fila no quede a medio llenar.
  const pocos = filtrados.length > 0 && filtrados.length <= 3;

  const inicio = useRef<HTMLDivElement>(null);

  // Al filtrar desde más abajo, se vuelve al comienzo de la lista.
  function elegirFiltro(nuevo: string | null) {
    setFiltro(nuevo);
    if (inicio.current && inicio.current.getBoundingClientRect().top < 0) {
      inicio.current.scrollIntoView({ block: "start" });
    }
  }

  return (
    <div ref={inicio} className="scroll-mt-20 bg-negro text-hueso">
      <div className="sticky top-17 z-10 sm:top-20 bg-negro">
        <div className={`${ANCHO} flex items-center gap-2 py-3 lg:py-2`}>
          <div ref={menuRef} className={`relative min-w-0 flex-1 sm:hidden ${busquedaAbierta ? "hidden" : ""}`}>
            <button
              ref={botonMenuRef}
              type="button"
              onClick={() => setMenuAbierto((v) => !v)}
              aria-expanded={menuAbierto}
              aria-controls="menu-filtros"
              aria-label={`Filtrar productos: ${opcionActual.label}`}
              className="flex h-11 w-full items-center justify-between gap-2 rounded-full bg-lobo px-5 text-base font-semibold text-negro"
            >
              <span className="truncate">{opcionActual.label}</span>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className={`h-5 w-5 shrink-0 transition-transform duration-200 ${menuAbierto ? "rotate-180" : ""}`}
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
            {menuAbierto && (
              <ul
                id="menu-filtros"
                className="absolute inset-x-0 top-[calc(100%+0.5rem)] max-h-[60svh] overflow-y-auto rounded-3xl border border-white/15 bg-grafito py-2 shadow-2xl"
              >
                {opciones.map((o) => {
                  const activo = o.valor === filtroActivo;
                  return (
                    <li key={o.valor ?? "todo"}>
                      <button
                        type="button"
                        aria-pressed={activo}
                        onClick={() => {
                          elegirFiltro(o.valor);
                          setMenuAbierto(false);
                        }}
                        className={`flex min-h-12 w-full items-center justify-between px-5 text-left text-base ${
                          activo
                            ? "font-semibold text-lobo"
                            : o.valor === "ofertas"
                              ? "text-aviso"
                              : "text-white"
                        }`}
                      >
                        {o.label}
                        {activo && (
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2.5}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                            className="h-4 w-4 shrink-0"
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

          <div
            role="group"
            aria-label="Filtrar productos"
            className="hidden min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none] sm:flex"
          >
            <button
              type="button"
              aria-pressed={filtroActivo === null}
              onClick={() => elegirFiltro(null)}
              className={pillClass(filtroActivo === null)}
            >
              Ver todo
            </button>
            {hayOfertas && (
              <button
                type="button"
                aria-pressed={filtroActivo === "ofertas"}
                onClick={() => elegirFiltro("ofertas")}
                className={
                  filtroActivo === "ofertas"
                    ? pillClass(true)
                    : `${pillClass(false)} text-aviso!`
                }
              >
                Ofertas
              </button>
            )}
            {categorias.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={filtroActivo === c}
                onClick={() => elegirFiltro(c)}
                className={pillClass(filtroActivo === c)}
              >
                {c}
              </button>
            ))}
          </div>

          {busquedaAbierta && (
            <input
              autoFocus
              type="search"
              aria-label="Buscar productos"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar productos"
              className="campo h-11! min-w-0 flex-1 rounded-full! sm:w-60! sm:flex-none"
            />
          )}
          <button
            type="button"
            onClick={() => {
              if (busquedaAbierta) setBusqueda("");
              setMenuAbierto(false);
              setBusquedaAbierta((v) => !v);
            }}
            aria-label={busquedaAbierta ? "Cerrar búsqueda" : "Buscar"}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors duration-150 hover:bg-white/15"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              className="h-5 w-5"
            >
              {busquedaAbierta ? (
                <path d="M6 6l12 12M18 6L6 18" />
              ) : (
                <>
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      <section className="luz-izq overflow-x-clip rounded-t-[2rem] bg-carbon sm:rounded-t-[2.5rem]">
        <div
          className={`${ANCHO} min-h-[60vh] pb-20 pt-10 ${
            pocos ? "lg:flex lg:gap-12 lg:pt-12" : "lg:pt-8"
          }`}
        >
          <TituloAnimado
            key={titulo}
            texto={titulo}
            nivel={nivelTitulo}
            className={`mb-8 shrink-0 text-5xl break-words sm:text-6xl lg:mb-7 ${
              pocos ? "lg:max-w-[32rem]" : ""
            } ${titulo.length > 10 ? "" : "2xl:text-7xl"}`}
          />
          <ProductGrid
            productos={filtrados}
            pocos={pocos}
            mensajeVacio={
              lista.length === 0
                ? "Estamos preparando los productos. Vuelve pronto."
                : "No encontramos productos con ese filtro."
            }
          />
        </div>
      </section>
    </div>
  );
}
