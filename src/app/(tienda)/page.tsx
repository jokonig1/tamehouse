import HeroCarrusel from "@/components/HeroCarrusel";
import TiendaFiltrable from "@/components/TiendaFiltrable";
import RevealOnScroll from "@/components/RevealOnScroll";
import Marquesina from "@/components/Marquesina";
import LoNuevo from "@/components/LoNuevo";
import TituloSeccion from "@/components/TituloSeccion";
import { getConfiguracionHero } from "@/lib/heroConfig";
import { getHeroSlides } from "@/lib/heroSlides";
import { getProductos } from "@/lib/productos";

// Sin esto Next genera la página una sola vez al publicar y Netlify
// la guarda en caché: lo que se cambia en el panel (productos, stock, fotos de portada y textos del home)
// no se vería hasta la siguiente publicación. Con revalidate la página
// se regenera como máximo una vez por minuto cuando alguien la visita.
export const revalidate = 60;

export default async function Home() {
  const [productos, heroSlides, heroConfig] = await Promise.all([
    getProductos(),
    getHeroSlides(),
    getConfiguracionHero(),
  ]);

  return (
    <div className="flex flex-col">
      <section className="relative -mt-20 flex h-[68vh] w-full flex-col items-center justify-end overflow-hidden bg-zinc-950 sm:h-auto sm:min-h-screen sm:items-stretch">
        <HeroCarrusel slides={heroSlides} />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />

        <div className="relative mx-auto flex w-full max-w-6xl flex-col items-center gap-3 px-6 pb-4 text-center sm:items-start sm:gap-6 sm:pb-12 sm:text-left">
          {heroConfig.subtitulo && (
            <span className="text-xs font-medium uppercase tracking-[0.3em] text-white/70">
              {heroConfig.subtitulo}
            </span>
          )}
          {heroConfig.titulo && (
            <h1 className="whitespace-nowrap text-[clamp(2rem,10vw,3.5rem)] font-extrabold uppercase leading-[0.85] tracking-tight text-white sm:text-[clamp(3rem,12vw,9rem)]">
              {heroConfig.titulo}
            </h1>
          )}
        </div>
      </section>

      <div id="fin-hero" className="h-px w-full" />

      {/* Todo lo de abajo del hero va sobre negro, con luces verdes de
          escenario de fondo, aunque el sistema esté en modo claro. */}
      <div className="relative overflow-hidden bg-zinc-950 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-40 top-24 h-[36rem] w-[36rem] animate-luz-escenario rounded-full bg-green-700/25 blur-[120px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-40 top-[60%] h-[32rem] w-[32rem] animate-luz-escenario rounded-full bg-green-800/20 blur-[120px] [animation-delay:3s]"
        />

        <Marquesina />

        <div className="relative">
          <RevealOnScroll>
            <LoNuevo productos={productos} />
          </RevealOnScroll>

          <section id="tienda" className="mx-auto w-full max-w-6xl scroll-mt-20 px-6 pb-20 pt-14 sm:pt-20">
            <RevealOnScroll>
              <TituloSeccion antetitulo="Merch oficial" titulo="Tienda" />
              <TiendaFiltrable productos={productos} />
            </RevealOnScroll>
          </section>
        </div>
      </div>
    </div>
  );
}
