import type { Metadata } from "next";
import EmbedBox from "@/components/EmbedBox";
import { getConfiguracionMusica } from "@/lib/musica";

export const metadata: Metadata = {
  title: "Música",
  description: "Escucha la música de Tamehouse.",
};

// Sin esto Next genera la página una sola vez al publicar y Netlify
// la guarda en caché: lo que se cambia en el panel (configuración de música)
// no se vería hasta la siguiente publicación. Con revalidate la página
// se regenera como máximo una vez por minuto cuando alguien la visita.
export const revalidate = 60;

export default async function Page() {
  const configuracion = await getConfiguracionMusica();
  const spotifyUrl = configuracion.spotify_url;
  const videoUrl = configuracion.youtube_url;
  const videoUrl2 = configuracion.youtube_url_2 ?? null;

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-black text-white">
      <div className="mx-auto w-full max-w-6xl px-6 py-6">
        <h1 className="text-3xl font-extrabold uppercase tracking-tight sm:hidden">
          Música
        </h1>

        <div className="mt-5 sm:mt-0">
          <EmbedBox url={spotifyUrl} tipo="spotify" titulo="Reproductor de Spotify" />

          {/* En celular un video debajo del otro, cada uno a todo el ancho;
              en computador siguen lado a lado. */}
          <div className="mt-6 grid grid-cols-1 gap-6 sm:-mt-10 sm:grid-cols-2 sm:gap-4">
            <EmbedBox url={videoUrl} tipo="video" titulo="Video oficial" />
            <EmbedBox url={videoUrl2} tipo="video" titulo="Video oficial" />
          </div>
        </div>
      </div>
    </div>
  );
}
