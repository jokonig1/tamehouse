import type { Metadata } from "next";
import { cache } from "react";
import ProductoDetalle from "@/components/ProductoDetalle";
import ProductoGaleria from "@/components/ProductoGaleria";
import VolverAtras from "@/components/VolverAtras";
import { getImagenesProducto, getProducto, getVariantes } from "@/lib/productos";

// Sin esto Next genera la página una sola vez al publicar y Netlify
// la guarda en caché: lo que se cambia en el panel (precio, stock, tallas y fotos del producto)
// no se vería hasta la siguiente publicación. Con revalidate la página
// se regenera como máximo una vez por minuto cuando alguien la visita.
export const revalidate = 60;

// La página y sus metadatos piden el mismo producto: cache evita
// consultar Supabase dos veces en la misma visita.
const cargarProducto = cache(getProducto);
const cargarImagenes = cache(getImagenesProducto);

// Título, descripción y foto del producto para Google y para la vista
// previa al compartir el link (WhatsApp, Instagram, etc.).
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const producto = await cargarProducto(id);
  if (!producto) return { title: "Producto no encontrado" };

  const imagenes = await cargarImagenes(producto.id);
  const descripcion =
    producto.descripcion?.trim().slice(0, 160) || `${producto.nombre} — merch oficial de Tamehouse.`;
  const foto = imagenes[0]?.url;

  return {
    title: producto.nombre,
    description: descripcion,
    alternates: { canonical: `/producto/${producto.id}` },
    openGraph: {
      title: producto.nombre,
      description: descripcion,
      url: `/producto/${producto.id}`,
      ...(foto ? { images: [{ url: foto, alt: producto.nombre }] } : {}),
    },
  };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const producto = await cargarProducto(id);

  if (!producto) {
    return (
      <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center bg-white text-black">
        <p className="text-zinc-500">Producto no encontrado.</p>
      </div>
    );
  }

  const [variantes, imagenes] = await Promise.all([
    getVariantes(producto.id),
    cargarImagenes(producto.id),
  ]);

  return (
    <div className="relative min-h-[calc(100vh-5rem)] w-full overflow-hidden bg-black text-white">
      {/* Luces verdes de escenario, como en el resto del sitio. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 top-10 h-[34rem] w-[34rem] animate-luz-escenario rounded-full bg-green-700/20 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 bottom-0 h-[28rem] w-[28rem] animate-luz-escenario rounded-full bg-green-800/15 blur-[120px] [animation-delay:3s]"
      />

      <div className="relative px-6 pt-6 sm:px-12">
        <VolverAtras />
      </div>

      <div className="relative mx-auto grid w-full max-w-6xl lg:grid-cols-2">
        <div className="flex items-center justify-center">
          <ProductoGaleria imagenes={imagenes} nombre={producto.nombre} />
        </div>

        <div className="flex items-start px-6 py-10 sm:px-12">
          <ProductoDetalle
            producto={producto}
            variantes={variantes}
            imagenUrl={imagenes[0]?.url ?? null}
          />
        </div>
      </div>
    </div>
  );
}
