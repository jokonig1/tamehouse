"use client";

import { useState } from "react";

// Muestra la dirección de despacho en un mapa para que el cliente
// confirme que la escribió bien. Usa OpenStreetMap (gratis, sin clave):
//   - Búsqueda: Nominatim, una sola consulta por clic. Su política de uso
//     pide máximo 1 consulta por segundo y prohíbe el autocompletado, por
//     eso se busca solo al apretar el botón.
//     https://operations.osmfoundation.org/policies/nominatim/
//   - Mapa: el mapa incrustado de openstreetmap.org (un iframe), sin
//     librerías extra.
// La búsqueda va directo del navegador a OpenStreetMap; no pasa por
// Netlify ni por Supabase. No bloquea la compra: si no encuentra la
// dirección, el cliente puede seguir igual.
//
// El componente padre lo monta con key={dirección}, así que al cambiar la
// calle, el número o la comuna el mapa se borra solo.

interface Resultado {
  lat: number;
  lon: number;
  exacta: boolean; // true si encontró el número de la casa, no solo la calle
}

type Estado =
  | { tipo: "inicial" }
  | { tipo: "buscando" }
  | { tipo: "encontrada"; resultado: Resultado }
  | { tipo: "no-encontrada" }
  | { tipo: "error" };

interface RespuestaNominatim {
  lat: string;
  lon: string;
  address?: { house_number?: string };
}

export default function MapaDireccion({
  calle,
  numero,
  comuna,
  region,
}: {
  calle: string;
  numero: string;
  comuna: string;
  region: string;
}) {
  const [estado, setEstado] = useState<Estado>({ tipo: "inicial" });
  const completa = !!calle.trim() && !!numero.trim() && !!comuna;

  async function buscar() {
    if (!completa || estado.tipo === "buscando") return;
    setEstado({ tipo: "buscando" });

    const consulta = [`${calle.trim()} ${numero.trim()}`, comuna, region, "Chile"]
      .filter(Boolean)
      .join(", ");
    const parametros = new URLSearchParams({
      q: consulta,
      format: "jsonv2",
      addressdetails: "1",
      countrycodes: "cl",
      limit: "1",
      "accept-language": "es",
    });

    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?${parametros}`, {
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) throw new Error(String(res.status));
      const datos = (await res.json()) as RespuestaNominatim[];
      const primero = datos[0];
      if (!primero) {
        setEstado({ tipo: "no-encontrada" });
        return;
      }
      setEstado({
        tipo: "encontrada",
        resultado: {
          lat: Number(primero.lat),
          lon: Number(primero.lon),
          exacta: !!primero.address?.house_number,
        },
      });
    } catch {
      setEstado({ tipo: "error" });
    }
  }

  if (estado.tipo === "encontrada") {
    const { lat, lon, exacta } = estado.resultado;
    const d = exacta ? 0.003 : 0.006;
    const bbox = [lon - d, lat - d, lon + d, lat + d].map((n) => n.toFixed(6)).join(",");
    const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat.toFixed(6)},${lon.toFixed(6)}`;

    return (
      <div className="flex flex-col gap-2">
        <iframe
          src={src}
          title="Mapa con tu dirección de despacho"
          className="h-56 w-full rounded-xl border-0 bg-grafito"
          loading="lazy"
        />
        <p className="text-sm text-humo">
          {exacta
            ? "¿Es aquí? Si el pin no calza con tu casa, revisa la calle y el número."
            : "Encontramos la calle, pero no el número exacto: el pin es aproximado. Si la calle es la correcta, puedes seguir."}{" "}
          <span className="text-humo/70">
            Mapa ©{" "}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              OpenStreetMap
            </a>
          </span>
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={buscar}
        disabled={!completa || estado.tipo === "buscando"}
        className="flex w-fit items-center gap-2 text-sm font-semibold text-hueso underline underline-offset-4 disabled:cursor-not-allowed disabled:no-underline disabled:opacity-50"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
          <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
          <circle cx="12" cy="9.5" r="2.5" />
        </svg>
        {estado.tipo === "buscando" ? "Buscando tu dirección..." : "Ver mi dirección en el mapa"}
      </button>
      {estado.tipo === "no-encontrada" && (
        <p className="text-sm text-humo">
          No encontramos esa dirección en el mapa. Revisa que la calle y el número estén bien
          escritos; si estás seguro, puedes seguir con la compra igual.
        </p>
      )}
      {estado.tipo === "error" && (
        <p className="text-sm text-humo">
          No pudimos cargar el mapa en este momento. Puedes seguir con la compra igual.
        </p>
      )}
    </div>
  );
}
