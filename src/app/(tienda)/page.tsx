import Marquesina from "@/components/Marquesina";
import HeroCarrusel from "@/components/HeroCarrusel";
import TiendaFiltrable from "@/components/TiendaFiltrable";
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

  const categorias = Array.from(
    new Set(productos.map((p) => p.categoria).filter((c): c is string => !!c))
  );
  const titulo = heroConfig.titulo?.trim();

  return (
    <div className="flex flex-col">
      <section className="relative flex h-[66svh] min-h-[28rem] w-full flex-col justify-end overflow-hidden bg-negro text-hueso sm:-mt-20 sm:h-svh">
        <HeroCarrusel slides={heroSlides} />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/25 via-45% to-black/30" />

        <div className="relative w-full px-4 pb-10 sm:px-10 sm:pb-9">
          {heroConfig.subtitulo && (
            <p className="entrada-portada-2 mb-4 font-[Arial,Helvetica,sans-serif] text-xs font-medium uppercase tracking-[0.3em] text-white/70 sm:mb-6">
              {heroConfig.subtitulo}
            </p>
          )}
          {titulo && (
            // El tamaño se calcula según el largo del texto que se pone en
            // el panel, para que siempre llene el ancho sin cortarse.
            <h1
              className="titulo entrada-portada whitespace-nowrap uppercase leading-[0.8]!"
              style={{ fontSize: `min(${Math.min(24, 104 / titulo.length)}vw, 24svh, 10rem)` }}
            >
              {titulo}
            </h1>
          )}
        </div>
      </section>

      <div id="fin-hero" className="h-px w-full bg-black" />

      <Marquesina categorias={categorias} />

      <div className="bg-negro pt-8 sm:pt-14">
        <section id="tienda" aria-label="Tienda" className="scroll-mt-20">
          <TiendaFiltrable productos={productos} />
        </section>
      </div>
    </div>
  );
}
