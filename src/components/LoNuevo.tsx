import Image from "next/image";
import Link from "next/link";
import { urlMiniatura } from "@/lib/miniatura";
import type { Producto } from "@/lib/productos";
import TituloSeccion from "@/components/TituloSeccion";

const formatoPrecio = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" });

// Los 5 productos más recientes con stock (getProductos ya los entrega
// del más nuevo al más antiguo): uno grande y cuatro chicos.
export default function LoNuevo({ productos }: { productos: Producto[] }) {
  const nuevos = productos.filter((p) => !p.agotado && p.imagenUrl).slice(0, 5);
  if (nuevos.length < 3) return null;

  return (
    <section className="mx-auto w-full max-w-6xl px-6 pt-14 sm:pt-20" aria-labelledby="titulo-lo-nuevo">
      <TituloSeccion antetitulo="Recién llegado" titulo="Lo nuevo" id="titulo-lo-nuevo" />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:grid-rows-2">
        {nuevos.map((p, i) => {
          const grande = i === 0;
          const precio = p.precioOferta ?? p.precio;
          return (
            <Link
              key={p.id}
              href={`/producto/${p.id}`}
              className={`group relative overflow-hidden rounded-2xl bg-zinc-900 ring-1 ring-white/10 transition-all duration-500 hover:-translate-y-1 hover:ring-green-500/60 hover:shadow-[0_20px_60px_-15px_rgba(34,197,94,0.55)] ${
                grande ? "col-span-2 aspect-[4/3] lg:row-span-2 lg:aspect-auto" : "aspect-square"
              }`}
            >
              <Image
                src={urlMiniatura(p.imagenUrl!)}
                alt={p.nombre}
                fill
                sizes={grande ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"}
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
              <span className="absolute left-3 top-3 rounded-full bg-green-600 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white shadow-lg shadow-green-900/50">
                Nuevo
              </span>
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                <p className={`font-bold uppercase leading-tight text-white ${grande ? "text-xl sm:text-3xl" : "text-sm"}`}>
                  {p.nombre}
                </p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <p className={`font-semibold text-green-400 ${grande ? "text-base sm:text-lg" : "text-xs sm:text-sm"}`}>
                    {formatoPrecio.format(precio)}
                  </p>
                  {grande && (
                    <span className="rounded-full bg-white px-4 py-2 text-xs font-bold uppercase tracking-widest text-black transition-colors group-hover:bg-green-600 group-hover:text-white">
                      Ver producto
                    </span>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
