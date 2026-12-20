import Image from "next/image";
import { urlMiniatura } from "@/lib/miniatura";
import Link from "next/link";
import type { Producto } from "@/lib/productos";

const formatoPrecio = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
});

export default function ProductGrid({
  productos,
  mensajeVacio = "Pronto disponible.",
}: {
  productos: Producto[];
  mensajeVacio?: string;
}) {
  if (productos.length === 0) {
    return <p className="text-sm text-white/60">{mensajeVacio}</p>;
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
      {productos.map((producto) => (
        <Link
          key={producto.id}
          href={`/producto/${producto.id}`}
          className="group flex flex-col rounded-2xl bg-zinc-900/80 p-2 ring-1 ring-white/10 transition-all duration-300 hover:-translate-y-1 hover:bg-zinc-900 hover:ring-green-500/60 hover:shadow-[0_18px_50px_-18px_rgba(34,197,94,0.5)] sm:p-2.5"
        >
          <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-zinc-800">
            {producto.agotado && (
              <span className="absolute left-2 top-2 z-10 rounded-full bg-black/80 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white ring-1 ring-white/20 backdrop-blur">
                Sin stock
              </span>
            )}
            {!producto.agotado && producto.precioOferta !== null && (
              <span className="absolute left-2 top-2 z-10 rounded-full bg-red-600 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white shadow-lg shadow-red-900/50">
                Oferta
              </span>
            )}
            {producto.imagenUrl && (
              <Image
                src={urlMiniatura(producto.imagenUrl)}
                alt={producto.nombre}
                fill
                sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                className={`object-cover transition-transform duration-500 ease-out group-hover:scale-105 ${producto.agotado ? "opacity-50 grayscale" : ""}`}
              />
            )}
          </div>
          <div className="flex flex-1 flex-col px-1.5 pb-1 pt-3">
            <p className="text-sm font-semibold text-white">
              {producto.nombre}
            </p>
            <div className="mt-auto flex items-center justify-between gap-2 pt-1">
              {producto.precioOferta !== null ? (
                <p className="flex flex-wrap items-baseline gap-1.5 text-sm">
                  <span className="font-semibold text-red-400">
                    {formatoPrecio.format(producto.precioOferta)}
                  </span>
                  <span className="text-white/40 line-through">
                    {formatoPrecio.format(producto.precio)}
                  </span>
                  <span className="rounded bg-red-600 px-1.5 py-0.5 text-xs font-bold text-white">
                    -
                    {Math.round(
                      (1 - producto.precioOferta / producto.precio) * 100,
                    )}
                    %
                  </span>
                </p>
              ) : (
                <p className="text-sm text-white/70">
                  {formatoPrecio.format(producto.precio)}
                </p>
              )}
              {/* Atajo visual para agregar al carrito: está dentro del mismo
                link, así que abre la ficha del producto (donde se elige
                talla y cantidad). No se muestra si está agotado. */}
              {!producto.agotado && (
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-black transition-all duration-300 group-hover:scale-110 group-hover:bg-green-500 group-hover:text-black"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-[18px] w-[18px]"
                  >
                    <circle cx="9" cy="20.8" r="1.3" />
                    <circle cx="17" cy="20.8" r="1.3" />
                    <path d="M2.5 7h2.2l1.9 10h10.9l1.8-6.5H10" />
                    <path d="M15 1.5v5M12.5 4h5" />
                  </svg>
                </span>
              )}
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
