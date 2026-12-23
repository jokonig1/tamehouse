"use client";

import { useMemo, useRef, useState } from "react";
import ProductGrid from "@/components/ProductGrid";
import TituloAnimado from "@/components/TituloAnimado";
import { PRODUCTOS_BOCETO, type Producto } from "@/lib/productos";

const ANCHO = "mx-auto w-full max-w-[120rem] px-4 sm:px-10";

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
      <div className="sticky top-20 z-10 bg-negro">
        <div className={`${ANCHO} flex items-center gap-2 py-3 lg:py-2`}>
          <div
            role="group"
            aria-label="Filtrar productos"
            className="-ml-4 flex min-w-0 flex-1 gap-1 overflow-x-auto px-4 [scrollbar-width:none] sm:ml-0 sm:px-0"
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
              className="campo h-11! w-36! rounded-full! sm:w-60!"
            />
          )}
          <button
            type="button"
            onClick={() => {
              if (busquedaAbierta) setBusqueda("");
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
            mensajeVacio="No encontramos productos con ese filtro."
          />
        </div>
      </section>
    </div>
  );
}
