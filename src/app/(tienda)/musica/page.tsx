import type { Metadata } from "next";
import EmbedBox from "@/components/EmbedBox";
import ProductGrid from "@/components/ProductGrid";
import TituloAnimado from "@/components/TituloAnimado";
import { getConfiguracionMusica } from "@/lib/musica";
import { getProductos } from "@/lib/productos";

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
  const [configuracion, productos] = await Promise.all([getConfiguracionMusica(), getProductos()]);
  const spotifyUrl = configuracion.spotify_url;
  const videoUrl = configuracion.youtube_url;
  const videoUrl2 = configuracion.youtube_url_2 ?? null;

  // Se reconoce por palabras y no por el nombre exacto, para que también
  // entren categorías futuras como "Vinilos de colección" o "Cassettes".
  const discos = productos.filter((p) => /vinilo|disco|\bcds?\b|cassette|casete/i.test(p.categoria ?? ""));

  return (
    <div>
      <section className="bg-negro text-hueso">
        <div className="mx-auto w-full max-w-[90rem] px-4 pb-16 pt-10 sm:px-10 lg:pt-8">
          <TituloAnimado
            texto="Música"
            nivel="h1"
            className="text-[17vw] leading-[0.9]! sm:text-7xl 2xl:text-8xl"
          />
          <div className="mt-8 sm:mt-12">
            <EmbedBox url={spotifyUrl} tipo="spotify" titulo="Reproductor de Spotify" />
          </div>
          <div className="mt-4 grid gap-4 sm:mt-6 sm:grid-cols-2 sm:gap-6">
            <EmbedBox url={videoUrl} tipo="video" titulo="Video oficial" />
            <EmbedBox url={videoUrl2} tipo="video" titulo="Video oficial" />
          </div>
        </div>
      </section>

      {discos.length > 0 && (
        <section className="luz-der overflow-x-clip bg-carbon">
          <div className="mx-auto w-full max-w-[120rem] px-4 py-14 sm:px-10">
            <TituloAnimado texto="¡Escúchalo en tu casa!" className="text-5xl 2xl:text-7xl" />
            <p className="mb-8 mt-4 text-lg text-white/80">
              Llévate la música de Aerstame en formato físico.
            </p>
            <ProductGrid productos={discos} />
          </div>
        </section>
      )}
    </div>
  );
}
