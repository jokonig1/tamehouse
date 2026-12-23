import type { MetadataRoute } from "next";
import { getProductos } from "@/lib/productos";
import { URL_SITIO } from "@/lib/sitio";

// Se regenera cada hora para incluir productos nuevos.
export const revalidate = 3600;

// Lista de páginas públicas para Google.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fijas = ["", "/catalogo", "/musica", "/shows", "/politicas/terminos", "/politicas/envios", "/politicas/devoluciones", "/politicas/privacidad"];
  const productos = await getProductos();

  return [
    ...fijas.map((ruta) => ({ url: `${URL_SITIO}${ruta}` })),
    ...productos.map((p) => ({ url: `${URL_SITIO}/producto/${p.id}` })),
  ];
}
