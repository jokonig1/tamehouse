"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { urlMiniatura } from "@/lib/miniatura";
import type { Producto } from "@/lib/productos";

const formatoPrecio = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
});

export default function TarjetaProducto({
  producto,
  formato = "aspect-[4/5]",
  sizes = "(min-width: 1280px) 17vw, (min-width: 640px) 33vw, 50vw",
  grande = false,
  doble = false,
}: {
  producto: Producto;
  formato?: string;
  sizes?: string;
  grande?: boolean;
  /** En computador, muestra las dos primeras fotos una al lado de la otra. */
  doble?: boolean;
}) {
  const lado = doble && producto.imagenHoverUrl ? "lg:hidden!" : "";
  // La segunda foto se pide recién cuando el mouse entra a la tarjeta, y la
  // primera no se va hasta que la otra llegó. En celular no se descarga.
  const [pedirSegunda, setPedirSegunda] = useState(false);
  const [segundaLista, setSegundaLista] = useState(false);
  const enOferta = producto.precioOferta !== null;

  return (
    <Link
      href={`/producto/${producto.id}`}
      className="group block"
      onPointerEnter={(e) => e.pointerType === "mouse" && setPedirSegunda(true)}
    >
      <div className={`foco relative isolate overflow-hidden rounded-[1.75rem] transition-transform duration-300 ease-salida group-active:scale-[0.98] lg:rounded-3xl ${formato}`}>
        {producto.imagenUrl && (
          <Image
            src={urlMiniatura(producto.imagenUrl)}
            alt={producto.nombre}
            fill
            sizes={sizes}
            className={`${lado} object-cover mix-blend-multiply transition-[opacity,scale] duration-500 ease-salida [@media(hover:hover)]:group-hover:scale-105 ${
              producto.agotado ? "opacity-45" : ""
            } ${segundaLista ? "[@media(hover:hover)]:group-hover:opacity-0" : ""}`}
          />
        )}
        {/* Segunda foto (el reverso o el detalle) al pasar el mouse. */}
        {pedirSegunda && producto.imagenHoverUrl && (
          <Image
            src={urlMiniatura(producto.imagenHoverUrl)}
            alt=""
            fill
            sizes={sizes}
            onLoad={() => setSegundaLista(true)}
            className={`${lado} hidden object-cover mix-blend-multiply opacity-0 transition-[opacity,scale] duration-500 ease-salida group-hover:scale-105 [@media(hover:hover)]:block ${
              !segundaLista ? "" : producto.agotado ? "group-hover:opacity-45" : "group-hover:opacity-100"
            }`}
          />
        )}
        {doble && producto.imagenUrl && producto.imagenHoverUrl && (
          <span className="absolute inset-0 hidden lg:flex">
            {[producto.imagenUrl, producto.imagenHoverUrl].map((url, i) => (
              <span key={url} className="relative h-full flex-1 overflow-hidden">
                <Image
                  src={url}
                  alt={i === 0 ? producto.nombre : ""}
                  fill
                  sizes="25vw"
                  className={`${i === 0 ? "object-contain p-4" : "object-cover object-[50%_15%]"} mix-blend-multiply transition-[scale] duration-500 ease-salida group-hover:scale-105 ${
                    producto.agotado ? "opacity-45" : ""
                  }`}
                />
              </span>
            ))}
          </span>
        )}
        {(producto.agotado || enOferta) && (
          <span
            className={`absolute left-3 top-3 z-10 rounded-full px-3 py-1 text-sm font-bold ${
              producto.agotado ? "bg-negro text-hueso" : "bg-aviso text-negro"
            }`}
          >
            {producto.agotado
              ? "Sin stock"
              : `-${Math.round((1 - producto.precioOferta! / producto.precio) * 100)}%`}
          </span>
        )}
      </div>

      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={`text-pretty font-bold leading-snug ${
              grande ? "text-lg lg:text-base 2xl:text-lg" : "text-base 2xl:text-lg"
            }`}
          >
            {producto.nombre}
          </p>
          <p
            className={`mt-0.5 flex flex-wrap items-baseline gap-x-2 tabular-nums ${
              grande ? "text-base" : "text-base"
            }`}
          >
            <span className={enOferta ? "font-bold" : ""}>
              {formatoPrecio.format(producto.precioOferta ?? producto.precio)}
            </span>
            {enOferta && (
              <span className="text-humo line-through">
                {formatoPrecio.format(producto.precio)}
              </span>
            )}
          </p>
        </div>
        {/* Atajo visual: está dentro del mismo link, así que abre la ficha,
            donde se elige talla y cantidad. No sale si está agotado. */}
        {!producto.agotado && (
          <span
            aria-hidden="true"
            className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors duration-200 sm:flex bg-hueso text-negro group-hover:bg-lobo"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <circle cx="9" cy="20.8" r="1.3" />
              <circle cx="17" cy="20.8" r="1.3" />
              <path d="M2.5 7h2.2l1.9 10h10.9l1.8-6.5H10" />
              <path d="M15 1.5v5M12.5 4h5" />
            </svg>
          </span>
        )}
      </div>
    </Link>
  );
}
