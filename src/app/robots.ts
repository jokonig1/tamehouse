import type { MetadataRoute } from "next";
import { URL_SITIO } from "@/lib/sitio";

// Le dice a Google qué puede indexar: la tienda sí; el panel, la API,
// el checkout y las cuentas de clientes no.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/checkout", "/carrito", "/mi-cuenta", "/login", "/registro"],
    },
    sitemap: `${URL_SITIO}/sitemap.xml`,
  };
}
