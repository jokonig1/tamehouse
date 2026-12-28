"use client";

import { useEffect, useRef, useState } from "react";
import type { EstadoPedido } from "@/lib/types";

// Estados de un pedido como se ven en el panel. En la base se siguen
// llamando pagado / preparando / despachado / entregado; solo cambia
// cómo se muestran ("pagado" se ve como "Nuevo": ya está pagado y falta
// prepararlo).
//
// Quién cambia cada estado:
//   - Nuevo -> Preparando: a mano, en el panel (y de vuelta, si fue un error).
//   - Preparando -> En camino: solo, cuando Chilexpress recibe el paquete
//     (netlify/functions/sync-envios.ts, cada 30 minutos).
//   - En camino -> Entregado: solo, cuando Chilexpress lo entrega o el
//     cliente lo retira en sucursal (misma función).
export const ESTADOS_PEDIDO: Record<
  EstadoPedido,
  { label: string; pill: string; manual: boolean }
> = {
  pagado: {
    label: "Nuevo",
    pill: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
    manual: true,
  },
  preparando: {
    label: "Preparando",
    pill: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
    manual: true,
  },
  despachado: {
    label: "En camino",
    pill: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
    manual: false,
  },
  entregado: {
    label: "Entregado",
    pill: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
    manual: false,
  },
};

const OPCIONES_MANUALES: EstadoPedido[] = ["pagado", "preparando"];

const PILL = "inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold";

// Píldora del estado. Si el estado se cambia a mano (Nuevo o Preparando),
// al apretarla se abre un menú con las opciones en sus colores. Si se
// actualiza solo (En camino, Entregado), es solo informativa.
export default function SelectorEstadoPedido({
  estado,
  guardando,
  onCambiar,
}: {
  estado: EstadoPedido;
  guardando: boolean;
  onCambiar: (nuevo: EstadoPedido) => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef<HTMLDivElement>(null);
  const info = ESTADOS_PEDIDO[estado];

  // Cerrar al hacer clic o tocar fuera, o con Escape.
  useEffect(() => {
    if (!abierto) return;
    function fuera(e: MouseEvent | TouchEvent) {
      if (contenedor.current && !contenedor.current.contains(e.target as Node)) setAbierto(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") setAbierto(false);
    }
    document.addEventListener("mousedown", fuera);
    document.addEventListener("touchstart", fuera);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("touchstart", fuera);
      document.removeEventListener("keydown", escape);
    };
  }, [abierto]);

  if (!info.manual) {
    return (
      <span
        className={`${PILL} ${info.pill}`}
        title="Se actualiza solo con el seguimiento de Chilexpress"
        onClick={(e) => e.stopPropagation()}
      >
        {info.label}
      </span>
    );
  }

  return (
    <div ref={contenedor} className="relative w-fit" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        disabled={guardando}
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-label={`Estado: ${info.label}. Cambiar estado`}
        className={`${PILL} ${info.pill} cursor-pointer disabled:cursor-wait disabled:opacity-60`}
      >
        {info.label}
        <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5" aria-hidden="true">
          <path d="M5.5 7.5l4.5 4.5 4.5-4.5z" />
        </svg>
      </button>

      {abierto && (
        <ul
          role="listbox"
          aria-label="Cambiar estado del pedido"
          className="absolute right-0 z-20 mt-1.5 flex w-44 flex-col gap-1 rounded-lg border border-zinc-200 bg-white p-1.5 shadow-lg sm:left-0 sm:right-auto dark:border-white/[.145] dark:bg-zinc-900"
        >
          {OPCIONES_MANUALES.map((valor) => {
            const opcion = ESTADOS_PEDIDO[valor];
            const actual = valor === estado;
            return (
              <li key={valor} role="option" aria-selected={actual}>
                <button
                  type="button"
                  onClick={() => {
                    setAbierto(false);
                    if (!actual) onCambiar(valor);
                  }}
                  className="flex w-full items-center justify-between rounded-md px-2 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <span className={`${PILL} ${opcion.pill}`}>{opcion.label}</span>
                  {actual && (
                    <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 text-zinc-500" aria-hidden="true">
                      <path d="M8 13.2 4.8 10l-1.1 1.1L8 15.4l8.3-8.3-1.1-1.1z" />
                    </svg>
                  )}
                </button>
              </li>
            );
          })}
          <li className="border-t border-zinc-200 px-2 pt-1.5 pb-0.5 text-[11px] leading-snug text-zinc-500 dark:border-white/[.145] dark:text-zinc-400">
            &ldquo;En camino&rdquo; y &ldquo;Entregado&rdquo; se actualizan solos con Chilexpress.
          </li>
        </ul>
      )}
    </div>
  );
}
