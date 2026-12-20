import type { Metadata } from "next";
import EmbedBox from "@/components/EmbedBox";
import { getConfiguracionMusica } from "@/lib/musica";
import { getProductos } from "@/lib/productos";
import ProductGrid from "@/components/ProductGrid";
import TituloSeccion from "@/components/TituloSeccion";
import RevealOnScroll from "@/components/RevealOnScroll";
import Link from "next/link";

// Categorías que se ofrecen como "música en físico" bajo los videos.
const CATEGORIAS_MUSICA = ["Vinilos", "CDs"];

function Ecualizador() {
  return (
    <span className="flex h-4 items-end gap-[3px]" aria-hidden="true">
      <span className="h-full w-[3px] origin-bottom animate-ecualizador rounded-full bg-green-500" />
      <span className="h-full w-[3px] origin-bottom animate-ecualizador rounded-full bg-green-500 [animation-delay:-0.4s]" />
      <span className="h-full w-[3px] origin-bottom animate-ecualizador rounded-full bg-green-500 [animation-delay:-0.2s]" />
      <span className="h-full w-[3px] origin-bottom animate-ecualizador rounded-full bg-green-500 [animation-delay:-0.7s]" />
    </span>
  );
}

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
  const musicaFisica = productos
    .filter((p) => !p.agotado && p.categoria !== null && CATEGORIAS_MUSICA.includes(p.categoria))
    .slice(0, 4);
  const spotifyUrl = configuracion.spotify_url;
  const videoUrl = configuracion.youtube_url;
  const videoUrl2 = configuracion.youtube_url_2 ?? null;

  return (
    <div className="relative min-h-[calc(100vh-5rem)] overflow-hidden bg-black text-white">
      {/* Luces verdes de escenario de fondo, como en el home. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 -top-20 h-[32rem] w-[32rem] animate-luz-escenario rounded-full bg-green-700/20 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 top-[45%] h-[30rem] w-[30rem] animate-luz-escenario rounded-full bg-green-800/20 blur-[120px] [animation-delay:3s]"
      />

      <div className="relative mx-auto w-full max-w-6xl px-6 py-6 sm:py-10">
        <TituloSeccion antetitulo="Escucha a Aerstame" titulo="Música" principal />

        <p className="-mt-4 mb-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.25em] text-white/70">
          <Ecualizador />
          Ahora suena
        </p>

        {/* Mismo orden de siempre: Spotify arriba y los dos videos abajo. */}
        <div>
          <EmbedBox url={spotifyUrl} tipo="spotify" titulo="Reproductor de Spotify" />

          <div className="-mt-10 grid grid-cols-2 gap-4">
            <EmbedBox url={videoUrl} tipo="video" titulo="Video oficial" />
            <EmbedBox url={videoUrl2} tipo="video" titulo="Video oficial" />
          </div>
        </div>

        {musicaFisica.length > 0 && (
          <RevealOnScroll className="mt-16 sm:mt-20">
            <TituloSeccion antetitulo="Llévala contigo" titulo="Música en físico" />
            <ProductGrid productos={musicaFisica} />
            <div className="mt-8 flex justify-center">
              <Link
                href="/#tienda"
                className="rounded-full bg-green-500 px-6 py-3 text-xs font-bold uppercase tracking-widest text-black shadow-[0_0_30px_rgba(34,197,94,0.35)] transition-all hover:scale-105 hover:bg-green-400"
              >
                Ver toda la tienda
              </Link>
            </div>
          </RevealOnScroll>
        )}
      </div>
    </div>
  );
}
