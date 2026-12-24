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

  if (imagenes.length === 0) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center p-16">
        <p className="text-lg">Imagen próximamente</p>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col items-center gap-5 px-4 pb-8 pt-16 sm:px-10 sm:pt-20">
      <button
        type="button"
        onClick={() => setAmpliada(true)}
        aria-label="Ver imagen en grande"
        className="w-full max-w-2xl cursor-zoom-in foco overflow-hidden rounded-[2rem]"
      >
        <Image
          src={imagenes[seleccionada].url}
          alt={nombre}
          width={900}
          height={1200}
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="h-auto max-h-[62svh] w-full object-contain brightness-[1.1] mix-blend-multiply lg:max-h-[calc(100svh-16rem)]"
          priority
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
              src={imagenes[seleccionada].url}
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
