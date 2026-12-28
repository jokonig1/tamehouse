"use client";

import Image from "next/image";
import { urlMiniatura } from "@/lib/miniatura";
import { useState } from "react";
import type { ProductoImagen } from "@/lib/types";

export default function ProductoGaleria({
  imagenes,
  nombre,
}: {
  imagenes: ProductoImagen[];
  nombre: string;
}) {
  const [seleccionada, setSeleccionada] = useState(0);
  const [ampliada, setAmpliada] = useState(false);
  // Proporción (ancho / alto) real de cada foto, que se conoce al cargarla.
  // Con ella el recuadro toma la forma de la foto y no quedan bordes a los
  // lados. Mientras carga se usa 3:4, el formato más común de las fotos.
  const [proporciones, setProporciones] = useState<Record<string, number>>({});

  if (imagenes.length === 0) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center p-16">
        <p className="text-lg">Imagen próximamente</p>
      </div>
    );
  }

  const actual = imagenes[seleccionada];
  const proporcion = proporciones[actual.id] ?? 3 / 4;

  return (
    <div className="flex w-full flex-col items-center gap-5 px-4 pb-8 pt-16 sm:px-10 sm:pt-20">
      {/* El ancho es el menor entre: 42rem, el espacio disponible y el que
          permite el alto máximo (62% de la pantalla; en escritorio, la
          pantalla menos el encabezado). El alto sale de la proporción. */}
      <button
        type="button"
        onClick={() => setAmpliada(true)}
        aria-label="Ver imagen en grande"
        style={{ "--proporcion": proporcion, aspectRatio: proporcion } as React.CSSProperties}
        className="relative w-[min(42rem,100%,calc(62svh*var(--proporcion)))] cursor-zoom-in foco overflow-hidden rounded-[2rem] lg:w-[min(42rem,100%,calc((100svh-16rem)*var(--proporcion)))]"
      >
        <Image
          src={actual.url}
          alt={nombre}
          fill
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-contain brightness-[1.1] mix-blend-multiply"
          priority
          onLoad={(e) => {
            const { naturalWidth, naturalHeight } = e.currentTarget;
            if (naturalWidth > 0 && naturalHeight > 0) {
              const id = actual.id;
              setProporciones((previas) =>
                previas[id] ? previas : { ...previas, [id]: naturalWidth / naturalHeight }
              );
            }
          }}
        />
      </button>

      {imagenes.length > 1 && (
        <div className="flex flex-wrap justify-center gap-3">
          {imagenes.map((imagen, i) => (
            <button
              key={imagen.id}
              type="button"
              onClick={() => setSeleccionada(i)}
              aria-label={`Ver foto ${i + 1} de ${imagenes.length}`}
              aria-pressed={i === seleccionada}
              className={`relative h-20 w-16 shrink-0 overflow-hidden rounded-xl border-[3px] bg-[#d6d7d9] transition-colors duration-150 ${
                i === seleccionada ? "border-lobo" : "border-transparent hover:border-white/50"
              }`}
            >
              <Image src={urlMiniatura(imagen.url)} alt="" fill sizes="56px" className="object-cover mix-blend-multiply" />
            </button>
          ))}
        </div>
      )}

      {ampliada && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-6"
          onClick={() => setAmpliada(false)}
        >
          <button
            type="button"
            onClick={() => setAmpliada(false)}
            aria-label="Cerrar"
            className="absolute right-4 top-4 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-hueso text-negro hover:bg-lobo"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="h-6 w-6">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          <div className="relative h-full max-h-[85vh] w-full max-w-2xl" onClick={(e) => e.stopPropagation()}>
            <Image
              src={actual.url}
              alt={nombre}
              fill
              sizes="90vw"
              className="object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
