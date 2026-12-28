"use client";

import { useCallback, useEffect, useState } from "react";

// Una guía cuesta desde unos $4.500: bajo el primer umbral conviene
// recargar; bajo el segundo, puede que no alcance ni para una.
const UMBRAL_BAJO = 10000;
const UMBRAL_CRITICO = 5000;

interface Saldo {
  saldo: number;
  moneda: string;
  consultadoEn: string;
}

async function pedirSaldo(metodo: "GET" | "POST"): Promise<Saldo | null> {
  try {
    const resp = await fetch("/api/envios/saldo", { method: metodo });
    return resp.ok ? ((await resp.json()) as Saldo) : null;
  } catch {
    return null;
  }
}

// compacto: versión del tamaño de las tarjetas de resumen (pestaña
// Pedidos). Sin él, la tarjeta ancha del dashboard.
export default function SaldoEnvia({ compacto = false }: { compacto?: boolean }) {
  const [saldo, setSaldo] = useState<Saldo | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let vigente = true;
    pedirSaldo("GET").then((s) => {
      if (!vigente) return;
      setSaldo(s);
      setCargando(false);
    });
    return () => {
      vigente = false;
    };
  }, []);

  const actualizar = useCallback(async () => {
    setCargando(true);
    setSaldo(await pedirSaldo("POST"));
    setCargando(false);
  }, []);

  const critico = saldo !== null && saldo.saldo < UMBRAL_CRITICO;
  const bajo = saldo !== null && !critico && saldo.saldo < UMBRAL_BAJO;

  const borde = critico
    ? "border-red-300 bg-red-50 dark:border-red-500/40 dark:bg-red-950"
    : bajo
      ? "border-amber-300 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-950"
      : "border-zinc-200 bg-white dark:border-white/[.145] dark:bg-zinc-900";

  const valor = saldo
    ? new Intl.NumberFormat("es-CL", { style: "currency", currency: saldo.moneda }).format(saldo.saldo)
    : cargando
      ? "Consultando..."
      : "No disponible";

  const detalle = saldo
    ? `Consultado a las ${new Date(saldo.consultadoEn).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}`
    : cargando
      ? null
      : "Envia no entregó el saldo. Revísalo en su página.";

  if (compacto) {
    return (
      <div className={`rounded-xl border p-5 ${borde}`} aria-live="polite">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Saldo en Envia</p>
          <button
            type="button"
            onClick={actualizar}
            disabled={cargando}
            aria-label="Actualizar saldo de Envia"
            title="Actualizar"
            className="-m-1 rounded-md p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-50 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={`h-4 w-4 ${cargando ? "animate-spin" : ""}`} aria-hidden="true">
              <path d="M20 12a8 8 0 1 1-2.34-5.66" />
              <path d="M20 4v4h-4" />
            </svg>
          </button>
        </div>
        <p
          className={`mt-3 font-semibold tabular-nums tracking-tight ${
            saldo ? "text-3xl text-zinc-900 dark:text-zinc-100" : "text-xl text-zinc-400 dark:text-zinc-500"
          }`}
        >
          {valor}
        </p>
        {(critico || bajo) && (
          <p
            className={`mt-1 text-xs font-medium ${
              critico ? "text-red-700 dark:text-red-300" : "text-amber-800 dark:text-amber-300"
            }`}
          >
            {critico ? "Recarga ahora" : "Conviene recargar"}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border p-5 ${borde}`}>
      <div aria-live="polite">
        <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Saldo en Envia</p>
        <p
          className={`mt-1 text-3xl font-semibold tabular-nums tracking-tight ${
            saldo ? "text-zinc-900 dark:text-zinc-100" : "text-zinc-400 dark:text-zinc-500"
          }`}
        >
          {valor}
        </p>
        {(critico || bajo) && (
          <p
            className={`mt-1 text-sm font-medium ${
              critico ? "text-red-700 dark:text-red-300" : "text-amber-800 dark:text-amber-300"
            }`}
          >
            {critico ? "Recarga ahora: puede no alcanzar para una guía." : "Queda poco: conviene recargar."}
          </p>
        )}
        {detalle && <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{detalle}</p>}
      </div>

      <button
        type="button"
        onClick={actualizar}
        disabled={cargando}
        className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-50 disabled:opacity-50 dark:border-white/[.145] dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
      >
        {cargando ? "Actualizando..." : "Actualizar"}
      </button>
    </div>
  );
}
