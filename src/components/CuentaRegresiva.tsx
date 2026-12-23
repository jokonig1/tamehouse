"use client";

import { useSyncExternalStore } from "react";

function suscribir(avisar: () => void) {
  const reloj = setInterval(avisar, 1000);
  return () => clearInterval(reloj);
}

// Momento del show en hora de Chile, sin importar dónde esté el visitante.
function momentoShow(fecha: string, hora: string | null) {
  const comoUtc = new Date(`${fecha.slice(0, 10)}T${(hora ?? "00:00").slice(0, 5)}:00Z`);
  const enChile = new Date(comoUtc.toLocaleString("en-US", { timeZone: "America/Santiago" }));
  const enUtc = new Date(comoUtc.toLocaleString("en-US", { timeZone: "UTC" }));
  return comoUtc.getTime() + (enUtc.getTime() - enChile.getTime());
}

export default function CuentaRegresiva({ fecha, hora }: { fecha: string; hora: string | null }) {
  // En el servidor no hay "ahora": se dibujan guiones y al cargar parte.
  const ahora = useSyncExternalStore(
    suscribir,
    () => Math.floor(Date.now() / 1000),
    () => null
  );

  const objetivo = momentoShow(fecha, hora);
  if (Number.isNaN(objetivo)) return null;

  const faltan = ahora === null ? null : Math.floor(objetivo / 1000) - ahora;
  if (faltan !== null && faltan <= 0) {
    return <p className="titulo text-4xl text-lobo sm:text-5xl">¡Es hoy!</p>;
  }

  const partes = [
    { nombre: "días", valor: faltan === null ? null : Math.floor(faltan / 86400) },
    { nombre: "horas", valor: faltan === null ? null : Math.floor(faltan / 3600) % 24 },
    { nombre: "min", valor: faltan === null ? null : Math.floor(faltan / 60) % 60 },
    { nombre: "seg", valor: faltan === null ? null : faltan % 60 },
  ];

  return (
    <div role="timer" aria-label="Cuenta regresiva para el show" className="flex gap-2 sm:gap-3">
      {partes.map(({ nombre, valor }) => (
        <div
          key={nombre}
          className="w-[4.75rem] overflow-hidden rounded-2xl bg-black/45 py-3 text-center ring-1 ring-white/15 sm:w-24"
        >
          {/* La key hace que cada número nuevo entre con su movimiento. */}
          <span key={valor} className="cifra titulo block text-3xl tabular-nums sm:text-4xl">
            {valor === null ? "--" : String(valor).padStart(2, "0")}
          </span>
          <span className="mt-1 block text-sm text-white/75">{nombre}</span>
        </div>
      ))}
    </div>
  );
}
