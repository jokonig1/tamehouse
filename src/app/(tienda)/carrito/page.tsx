"use client";

import Image from "next/image";
import { urlMiniatura } from "@/lib/miniatura";
import Link from "next/link";
import { useState } from "react";
import { useCart, useRevisionCarrito } from "@/lib/cart";
import AvisosCarrito from "@/components/AvisosCarrito";

const formatoPrecio = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
});

export default function Page() {
  const { items, removeItem, updateCantidad, subtotal } = useCart();
  const avisosCarrito = useRevisionCarrito();
  const [avisoStockId, setAvisoStockId] = useState<string | null>(null);

  function sumar(id: string, cantidad: number, stockMaximo: number | null) {
    if (stockMaximo !== null && cantidad >= stockMaximo) {
      setAvisoStockId(id);
      setTimeout(() => setAvisoStockId(null), 2500);
      return;
    }
    updateCantidad(id, cantidad + 1);
  }

  if (items.length === 0) {
    return (
      <div className="flex min-h-[calc(100vh-5rem)] flex-col items-center justify-center gap-6 bg-negro px-6 text-center text-hueso">
        <div className="w-full max-w-md px-6">
          <AvisosCarrito avisos={avisosCarrito} />
        </div>
        <h1 className="titulo max-w-[12ch] text-5xl sm:text-7xl">Tu carrito está vacío</h1>
        <Link href="/#tienda" className="boton boton-principal">
          Ir a la tienda
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-negro text-hueso">
      <div className="mx-auto w-full max-w-[80rem] px-4 py-12 sm:px-10 sm:py-10">
        <h1 className="titulo text-4xl sm:text-5xl">
          Carrito
        </h1>

        {avisosCarrito.length > 0 && (
          <div className="mt-8">
            <AvisosCarrito avisos={avisosCarrito} />
          </div>
        )}

        <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-[1fr_360px]">
          <ul className="divide-y divide-white/10">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-4 py-6 sm:gap-6">
                <div className="relative h-32 w-26 shrink-0 overflow-hidden rounded-xl bg-[#d6d7d9]">
                  {item.imagenUrl && (
                    <Image
                      src={urlMiniatura(item.imagenUrl)}
                      alt={item.nombre}
                      fill
                      sizes="104px"
                      className="object-cover mix-blend-multiply"
                    />
                  )}
                </div>

                <div className="flex-1">
                  <p className="text-lg font-bold leading-snug">{item.nombre}</p>
                  {(item.talla || item.color) && (
                    <p className="mt-1 text-sm text-humo">
                      {[item.talla ? `Talla ${item.talla}` : null, item.color]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                  <div className="mt-3 flex h-11 w-fit items-center rounded-xl border border-white/20">
                    <button
                      type="button"
                      onClick={() => updateCantidad(item.id, item.cantidad - 1)}
                      className="flex h-full w-11 items-center justify-center hover:opacity-70"
                      aria-label="Restar"
                    >
                      −
                    </button>
                    <span className="w-8 text-center text-sm">{item.cantidad}</span>
                    <button
                      type="button"
                      onClick={() => sumar(item.id, item.cantidad, item.stockMaximo)}
                      className="flex h-full w-11 items-center justify-center hover:opacity-70"
                      aria-label="Sumar"
                    >
                      +
                    </button>
                  </div>
                  {avisoStockId === item.id && (
                    <p className="mt-2 text-sm font-semibold text-aviso">No queda más stock disponible.</p>
                  )}
                </div>

                <div className="flex flex-col items-end gap-2">
                  <span className="text-lg font-bold tabular-nums">
                    {formatoPrecio.format(item.precio * item.cantidad)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="text-sm text-humo underline hover:text-hueso"
                  >
                    Eliminar
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="h-fit rounded-[2rem] bg-carbon p-6 sm:p-8 lg:sticky lg:top-28">
            <div className="flex items-center justify-between text-sm text-humo">
              <span>Subtotal</span>
              <span>{formatoPrecio.format(subtotal)}</span>
            </div>
            <p className="mt-2 text-sm text-humo">El envío se calcula en el checkout.</p>

            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4 text-2xl font-bold tabular-nums">
              <span>Total</span>
              <span>{formatoPrecio.format(subtotal)}</span>
            </div>

            <Link
              href="/checkout"
              className="boton boton-principal mt-6 w-full"
            >
              Finalizar compra
            </Link>
            <Link
              href="/"
              className="mt-3 flex min-h-11 items-center justify-center text-base font-semibold text-humo hover:text-hueso"
            >
              Seguir comprando
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
