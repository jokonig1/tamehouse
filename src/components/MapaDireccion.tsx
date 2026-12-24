"use client";

import { useEffect, useState } from "react";

// Muestra la dirección de despacho en un mapa y le pide al cliente que la
// confirme antes de pagar, para evitar envíos a una dirección mal escrita.
// Usa OpenStreetMap (gratis, sin clave):
//   - Búsqueda: Nominatim. Se busca una sola vez, cuando la dirección está
//     completa y el cliente dejó de escribir por un momento (no letra por
//     letra). Su política de uso pide máximo 1 consulta por segundo y
//     prohíbe el autocompletado.
//     https://operations.osmfoundation.org/policies/nominatim/
//   - Mapa: el mapa incrustado de openstreetmap.org (un iframe), sin
//     librerías extra.
// La búsqueda va directo del navegador a OpenStreetMap; no pasa por
// Netlify ni por Supabase.
//
// El componente padre lo monta con key={dirección}: al cambiar la calle,
// el número o la comuna, se vuelve a buscar y hay que confirmar de nuevo.
// Si OpenStreetMap no encuentra la dirección, el cliente igual puede
// confirmarla y seguir. Si el mapa no responde, se da por confirmada sola:
// el mapa nunca deja a nadie sin poder comprar.

// Espera desde la última tecla antes de buscar.
const ESPERA_MS = 1200;

interface Resultado {
  lat: number;
  lon: number;
  exacta: boolean; // true si encontró el número de la casa, no solo la calle
}

type Estado =
  | { tipo: "esperando" }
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
  confirmada,
  onConfirmar,
}: {
  calle: string;
  numero: string;
  comuna: string;
  region: string;
  confirmada: boolean;
  onConfirmar: () => void;
}) {
  const [estado, setEstado] = useState<Estado>({ tipo: "esperando" });
  const completa = !!calle.trim() && !!numero.trim() && !!comuna;

  useEffect(() => {
    if (!completa) return;
    // cancelado: el cliente siguió escribiendo (o salió de la página) y
    // este resultado ya no sirve. El AbortController también corta la
    // búsqueda si tarda más de 10 segundos.
    let cancelado = false;
    const controlador = new AbortController();
    let limite: ReturnType<typeof setTimeout> | undefined;
    const temporizador = setTimeout(async () => {
      setEstado({ tipo: "buscando" });
      const parametros = new URLSearchParams({
        q: [`${calle.trim()} ${numero.trim()}`, comuna, region, "Chile"].filter(Boolean).join(", "),
        format: "jsonv2",
        addressdetails: "1",
        countrycodes: "cl",
        limit: "1",
        "accept-language": "es",
      });
      limite = setTimeout(() => controlador.abort(), 10000);
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?${parametros}`, {
          signal: controlador.signal,
        });
        if (!res.ok) throw new Error(String(res.status));
        const datos = (await res.json()) as RespuestaNominatim[];
        const primero = datos[0];
        if (cancelado) return;
        setEstado(
          primero
            ? {
                tipo: "encontrada",
                resultado: {
                  lat: Number(primero.lat),
                  lon: Number(primero.lon),
                  exacta: !!primero.address?.house_number,
                },
              }
            : { tipo: "no-encontrada" }
        );
      } catch {
        if (!cancelado) setEstado({ tipo: "error" });
      } finally {
        clearTimeout(limite);
      }
    }, ESPERA_MS);
    return () => {
      cancelado = true;
      clearTimeout(temporizador);
      clearTimeout(limite);
      controlador.abort();
    };
  }, [completa, calle, numero, comuna, region]);

  // Si el mapa no funciona (sin conexión con OpenStreetMap, un bloqueador,
  // un navegador antiguo), no se le pide confirmar: la compra sigue igual.
  useEffect(() => {
    if (estado.tipo === "error" && !confirmada) onConfirmar();
  }, [estado.tipo, confirmada, onConfirmar]);

  if (!completa) return null;

  const direccionTexto = `${calle.trim()} ${numero.trim()}, ${comuna}`;

  if (estado.tipo === "esperando" || estado.tipo === "buscando") {
    return (
      <div className="flex h-56 items-center justify-center rounded-xl bg-grafito text-sm text-humo">
        Buscando tu dirección en el mapa...
      </div>
    );
  }

  // Texto y botón de confirmación, iguales en todos los casos.
  const confirmacion = confirmada ? (
    <p className="flex items-center gap-2 text-sm font-semibold text-hueso">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 text-lobo" aria-hidden="true">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
      Dirección confirmada
    </p>
  ) : (
    <button type="button" onClick={onConfirmar} className="boton boton-linea w-full">
      {estado.tipo === "encontrada" ? "Sí, es mi dirección" : "Mi dirección está bien, continuar"}
    </button>
  );

  if (estado.tipo === "encontrada") {
    const { lat, lon, exacta } = estado.resultado;
    const d = exacta ? 0.003 : 0.006;
    const bbox = [lon - d, lat - d, lon + d, lat + d].map((n) => n.toFixed(6)).join(",");
    const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat.toFixed(6)},${lon.toFixed(6)}`;

    return (
      <div className="flex flex-col gap-3 rounded-xl border border-white/15 p-3">
        <p className="font-semibold text-hueso">¿Esta es tu dirección?</p>
        <iframe
          src={src}
          title="Mapa con tu dirección de despacho"
          className="h-56 w-full rounded-lg border-0 bg-grafito"
        />
        <p className="text-sm text-humo">
          {direccionTexto}.{" "}
          {exacta
            ? "Si el pin no calza con tu casa, corrige la calle o el número."
            : "Encontramos la calle, pero no el número exacto: el pin es aproximado."}{" "}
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
        {confirmacion}
      </div>
    );
  }

  if (estado.tipo === "error") {
    return (
      <p className="text-sm text-humo">
        No pudimos cargar el mapa en este momento. Puedes seguir con la compra igual; solo
        revisa que tu dirección esté bien escrita.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-white/15 p-3">
      <p className="text-sm text-humo">
        No encontramos &ldquo;{direccionTexto}&rdquo; en el mapa. Revisa que la calle y el
        número estén bien escritos. Si tu dirección está bien, confírmala para continuar.
      </p>
      {confirmacion}
    </div>
  );
}
