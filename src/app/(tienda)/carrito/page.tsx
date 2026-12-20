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
      <div className="relative flex min-h-[calc(100vh-5rem)] flex-col items-center justify-center gap-4 overflow-hidden bg-black text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-40 -top-20 h-[30rem] w-[30rem] animate-luz-escenario rounded-full bg-green-700/20 blur-[120px]"
        />
        <div className="relative w-full max-w-md px-6">
          <AvisosCarrito avisos={avisosCarrito} />
        </div>
        <p className="relative text-white/60">Tu carrito está vacío.</p>
        <Link href="/" className="relative rounded-full bg-green-500 px-6 py-3 text-xs font-bold uppercase tracking-widest text-black shadow-[0_0_30px_rgba(34,197,94,0.35)] transition-all hover:scale-105 hover:bg-green-400">
          Ir a la tienda
        </Link>
      </div>
    );
  }

  return (
    <div className="relative min-h-[calc(100vh-5rem)] overflow-hidden bg-black text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 -top-20 h-[30rem] w-[30rem] animate-luz-escenario rounded-full bg-green-700/20 blur-[120px]"
      />
      <div className="relative mx-auto w-full max-w-6xl px-6 py-16">
        <span className="text-xs font-semibold uppercase tracking-[0.3em] text-green-500">
          Tu selección
        </span>
        <h1 className="mt-2 text-5xl font-extrabold uppercase tracking-tight sm:text-6xl">
          Carrito
        </h1>

        {avisosCarrito.length > 0 && (
          <div className="mt-8">
            <AvisosCarrito avisos={avisosCarrito} />
          </div>
        )}

        <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-[1fr_360px]">
          <ul className="flex flex-col gap-3">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-4 rounded-2xl bg-zinc-900/80 p-3 ring-1 ring-white/10 sm:gap-6 sm:p-4">
                <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-zinc-800">
                  {item.imagenUrl && (
                    <Image
                      src={urlMiniatura(item.imagenUrl)}
                      alt={item.nombre}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  )}
                </div>

                <div className="flex-1">
                  <p className="font-semibold">{item.nombre}</p>
                  {(item.talla || item.color) && (
                    <p className="mt-1 text-sm text-white/50">
                      {[item.talla ? `Talla ${item.talla}` : null, item.color]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                  <div className="mt-3 flex h-9 w-fit items-center rounded-full border border-white/20 bg-white/5">
                    <button
                      type="button"
                      onClick={() => updateCantidad(item.id, item.cantidad - 1)}
                      className="flex h-full w-9 items-center justify-center transition-colors hover:text-green-400"
                      aria-label="Restar"
                    >
                      −
                    </button>
                    <span className="w-8 text-center text-sm">{item.cantidad}</span>
                    <button
                      type="button"
                      onClick={() => sumar(item.id, item.cantidad, item.stockMaximo)}
                      className="flex h-full w-9 items-center justify-center transition-colors hover:text-green-400"
                      aria-label="Sumar"
                    >
                      +
                    </button>
                  </div>
                  {avisoStockId === item.id && (
                    <p className="mt-2 text-xs text-red-400">No queda más stock disponible.</p>
                  )}
                </div>

                <div className="flex flex-col items-end gap-2">
                  <span className="font-semibold text-green-400">
                    {formatoPrecio.format(item.precio * item.cantidad)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="text-sm text-white/50 underline transition-colors hover:text-red-400"
                  >
                    Eliminar
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="h-fit rounded-2xl bg-zinc-900/80 p-6 ring-1 ring-white/10 lg:sticky lg:top-24">
            <div className="flex items-center justify-between text-sm text-white/70">
              <span>Subtotal</span>
              <span>{formatoPrecio.format(subtotal)}</span>
            </div>
            <p className="mt-2 text-xs text-white/40">El envío se calcula en el checkout.</p>

            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4 text-lg font-semibold">
              <span>Total</span>
              <span>{formatoPrecio.format(subtotal)}</span>
            </div>

            <Link
              href="/checkout"
              className="mt-6 flex h-12 items-center justify-center rounded-full bg-green-500 text-sm font-bold uppercase tracking-widest text-black shadow-[0_0_30px_rgba(34,197,94,0.35)] transition-all hover:scale-[1.02] hover:bg-green-400"
            >
              Finalizar compra
            </Link>
            <Link
              href="/"
              className="mt-3 flex items-center justify-center text-sm font-medium uppercase tracking-widest text-white/50 transition-colors hover:text-white"
            >
              Seguir comprando
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
