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
      <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center bg-negro text-hueso">
        <p className="text-lg">Producto no encontrado.</p>
      </div>
    );
  }

  const [variantes, imagenes] = await Promise.all([
    getVariantes(producto.id),
    cargarImagenes(producto.id),
  ]);


  return (
    <div className="luz-izq grid w-full bg-carbon text-hueso lg:min-h-[calc(100vh-5rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div>
        <div className="lg:sticky lg:top-20">
          <div className="absolute z-10 px-4 pt-3 sm:px-10 sm:pt-6">
            <VolverAtras />
          </div>
          <ProductoGaleria imagenes={imagenes} nombre={producto.nombre} />
        </div>
      </div>

      <div className="px-4 py-10 sm:px-10 lg:px-14 lg:pb-8 lg:pt-20">
        <ProductoDetalle
          producto={producto}
          variantes={variantes}
          imagenUrl={imagenes[0]?.url ?? null}
        />
      </div>
    </div>
  );
}
