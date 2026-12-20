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
      <div className="flex items-center justify-center p-16">
        <p className="text-sm text-zinc-400">Imagen próximamente</p>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col items-center gap-4 p-6 sm:p-10">
      <button
        type="button"
        onClick={() => setAmpliada(true)}
        aria-label="Ver imagen en grande"
        className="group w-full max-w-md cursor-zoom-in overflow-hidden rounded-2xl bg-zinc-900 ring-1 ring-white/10 shadow-[0_30px_80px_-30px_rgba(34,197,94,0.45)] transition-all duration-300 hover:ring-green-500/50"
      >
        <Image
          src={imagenes[seleccionada].url}
          alt={nombre}
          width={900}
          height={1200}
          sizes="(min-width: 1024px) 448px, 80vw"
          className="aspect-auto h-auto max-h-[600px] w-full object-contain transition-transform duration-500 group-hover:scale-[1.03]"
          priority
        />
      </button>

      {imagenes.length > 1 && (
        <div className="flex gap-3">
          {imagenes.map((imagen, i) => (
            <button
              key={imagen.id}
              type="button"
              onClick={() => setSeleccionada(i)}
              className={`relative h-16 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition-colors ${
                i === seleccionada ? "border-green-500" : "border-white/10 hover:border-white/40"
              }`}
            >
              <Image src={urlMiniatura(imagen.url)} alt="" fill sizes="56px" className="object-cover" />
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
            className="absolute right-6 top-6 flex h-10 w-10 items-center justify-center rounded-full border border-white/30 text-white hover:bg-white/10"
          >
            ✕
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
