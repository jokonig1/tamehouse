import type { Metadata } from "next";
import TiendaFiltrable from "@/components/TiendaFiltrable";
import { getProductos } from "@/lib/productos";

export const metadata: Metadata = {
  title: "Catálogo",
  description: "Poleras, vinilos y más merch oficial de Tamehouse.",
};

// Sin esto Next genera la página una sola vez al publicar y Netlify
// la guarda en caché: lo que se cambia en el panel (productos, precios y stock)
// no se vería hasta la siguiente publicación. Con revalidate la página
// se regenera como máximo una vez por minuto cuando alguien la visita.
export const revalidate = 60;

export default async function Page() {
  const productos = await getProductos();

  return (
    <div className="bg-zinc-950 text-white">
      <div className="mx-auto w-full max-w-6xl px-6 py-12">
        <h1 className="text-3xl font-extrabold uppercase tracking-tight">Tienda</h1>
        <div className="mt-6">
          <TiendaFiltrable productos={productos} />
        </div>
      </div>
    </div>
  );
}
