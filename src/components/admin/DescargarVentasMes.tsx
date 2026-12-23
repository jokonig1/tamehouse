"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

// Estados de un pedido cuyo pago Getnet ya confirmó.
const ESTADOS_PAGADOS = ["pagado", "preparando", "despachado", "entregado"];

const NOMBRE_ESTADO: Record<string, string> = {
  pagado: "Pagado",
  preparando: "Preparando",
  despachado: "Despachado",
  entregado: "Entregado",
};

interface VentaMes {
  id: string;
  created_at: string;
  estado: string;
  total: number;
  costo_envio: number | null;
  descuento_aplicado: number | null;
  codigo_descuento: string | null;
  destinatario_nombre: string | null;
  destinatario_email: string | null;
  getnet_request_id: string | null;
}

const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

// La tienda abrió en 2026: de ahí al año actual.
function anios(): string[] {
  const lista: string[] = [];
  for (let a = new Date().getFullYear(); a >= 2026; a--) lista.push(String(a));
  return lista;
}

const claseLista =
  "h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-900 outline-none transition-shadow focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";

function mesActual(): string {
  const hoy = new Date();
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}`;
}

// "19-12-2026 15:04", en la hora del computador (Chile).
function fechaHora(iso: string): string {
  const f = new Date(iso);
  const dos = (n: number) => String(n).padStart(2, "0");
  return `${dos(f.getDate())}-${dos(f.getMonth() + 1)}-${f.getFullYear()} ${dos(f.getHours())}:${dos(f.getMinutes())}`;
}

// Campo de CSV: entre comillas si trae separador, comillas o saltos de
// línea. Si empieza con =, +, - o @ se antepone un apóstrofo para que
// Excel no lo interprete como fórmula (un cliente podría escribir una
// en su nombre).
function campoCsv(valor: string | number | null | undefined): string {
  if (valor === null || valor === undefined) return "";
  let texto = String(valor);
  if (typeof valor === "string" && /^[=+\-@]/.test(texto)) texto = `'${texto}`;
  return /[;"\n\r]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

// Descarga una planilla (CSV que abre Excel) con las ventas pagadas del
// mes elegido, para que el contador cuadre lo vendido en la tienda con
// lo que Getnet informa al SII.
export default function DescargarVentasMes() {
  const [mes, setMes] = useState(mesActual);
  const [descargando, setDescargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function descargar() {
    if (!mes) return;
    setError(null);
    setDescargando(true);

    const [anio, numeroMes] = mes.split("-").map(Number);
    // Límites del mes en la hora del computador (Chile).
    const desde = new Date(anio, numeroMes - 1, 1);
    const hasta = new Date(anio, numeroMes, 1);

    const { data, error: errorConsulta } = await supabase
      .from("pedidos")
      .select(
        "id, created_at, estado, total, costo_envio, descuento_aplicado, codigo_descuento, destinatario_nombre, destinatario_email, getnet_request_id"
      )
      .in("estado", ESTADOS_PAGADOS)
      .gte("created_at", desde.toISOString())
      .lt("created_at", hasta.toISOString())
      .order("created_at", { ascending: true });

    setDescargando(false);

    if (errorConsulta) {
      setError("No se pudieron cargar las ventas. Intenta de nuevo.");
      return;
    }

    const ventas = (data ?? []) as VentaMes[];
    if (ventas.length === 0) {
      setError("No hay ventas pagadas en ese mes.");
      return;
    }

    const encabezado = [
      "Fecha",
      "N° pedido",
      "Cliente",
      "Correo",
      "Estado",
      "Envío",
      "Descuento",
      "Código de descuento",
      "Total",
      "N° transacción Getnet",
    ];

    const filas = ventas.map((v) => [
      fechaHora(v.created_at),
      v.id.slice(0, 8).toUpperCase(),
      v.destinatario_nombre,
      v.destinatario_email,
      NOMBRE_ESTADO[v.estado] ?? v.estado,
      v.costo_envio ?? 0,
      v.descuento_aplicado ?? 0,
      v.codigo_descuento,
      v.total,
      v.getnet_request_id,
    ]);

    const suma = (campo: (v: VentaMes) => number) => ventas.reduce((t, v) => t + campo(v), 0);
    filas.push([
      "TOTAL",
      `${ventas.length} pedidos`,
      "",
      "",
      "",
      suma((v) => v.costo_envio ?? 0),
      suma((v) => v.descuento_aplicado ?? 0),
      "",
      suma((v) => v.total),
      "",
    ]);

    // Punto y coma como separador y BOM al inicio: así Excel en español
    // separa bien las columnas y muestra los tildes.
    const csv =
      "\uFEFF" + [encabezado, ...filas].map((fila) => fila.map(campoCsv).join(";")).join("\r\n");

    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = `ventas-tamehouse-${mes}.csv`;
    enlace.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col items-start gap-1.5 sm:items-end">
      <div className="flex items-center gap-2">
        {/* Dos listas (mes y año) en vez de <input type="month">, que
            Safari y Firefox muestran como un campo de texto. */}
        <label htmlFor="mes-ventas" className="sr-only">
          Mes
        </label>
        <select
          id="mes-ventas"
          value={mes.slice(5, 7)}
          onChange={(e) => setMes(`${mes.slice(0, 4)}-${e.target.value}`)}
          className={claseLista}
        >
          {MESES.map((nombre, i) => (
            <option key={nombre} value={String(i + 1).padStart(2, "0")}>
              {nombre}
            </option>
          ))}
        </select>
        <label htmlFor="anio-ventas" className="sr-only">
          Año
        </label>
        <select
          id="anio-ventas"
          value={mes.slice(0, 4)}
          onChange={(e) => setMes(`${e.target.value}-${mes.slice(5, 7)}`)}
          className={claseLista}
        >
          {anios().map((anio) => (
            <option key={anio} value={anio}>
              {anio}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={descargar}
          disabled={descargando || !mes}
          className="flex h-10 items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-600 dark:bg-transparent dark:text-white dark:hover:bg-white/10"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
            <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
          </svg>
          {descargando ? "Preparando..." : "Descargar ventas del mes"}
        </button>
      </div>
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}
