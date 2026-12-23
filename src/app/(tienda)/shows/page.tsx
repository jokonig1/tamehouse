import type { Metadata } from "next";
import VistaShows from "@/components/VistaShows";
import { getProximosShows, getShowsAnteriores } from "@/lib/shows";

export const metadata: Metadata = {
  title: "Shows",
  description: "Próximos shows y fechas de Tamehouse.",
};

// Sin esto Next genera la página una sola vez al publicar y Netlify
// la guarda en caché: lo que se cambia en el panel (próximos shows)
// no se vería hasta la siguiente publicación. Con revalidate la página
// se regenera como máximo una vez por minuto cuando alguien la visita.
export const revalidate = 60;

export default async function Page() {
  const [shows, anteriores] = await Promise.all([getProximosShows(), getShowsAnteriores()]);

  return <VistaShows shows={shows} anteriores={anteriores} />;
}
