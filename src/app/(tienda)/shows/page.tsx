import type { Metadata } from "next";
import ShowCard from "@/components/ShowCard";
import Link from "next/link";
import { getProximosShows, getShowsAnteriores } from "@/lib/shows";
import TituloSeccion from "@/components/TituloSeccion";
import RevealOnScroll from "@/components/RevealOnScroll";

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
  const [shows, anteriores] = await Promise.all([getProximosShows(), getShowsAnteriores(2)]);

  return (
    <div className="relative min-h-[calc(100vh-5rem)] overflow-hidden bg-black text-white">
      {/* Luces verdes de escenario de fondo, como en el resto del sitio. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 -top-20 h-[32rem] w-[32rem] animate-luz-escenario rounded-full bg-green-700/20 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 top-[50%] h-[30rem] w-[30rem] animate-luz-escenario rounded-full bg-green-800/20 blur-[120px] [animation-delay:3s]"
      />

      <div className="relative mx-auto w-full max-w-6xl px-6 pb-16 pt-6 sm:pt-12">
        <TituloSeccion antetitulo="Próximas fechas" titulo="Shows" principal />

        {shows.length > 0 ? (
          <div className="flex flex-col gap-6">
            {shows.map((show) => (
              <ShowCard key={show.id} show={show} />
            ))}
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-2xl border border-green-500/30 bg-zinc-950/80 px-6 py-12 text-center shadow-[0_0_60px_-20px_rgba(34,197,94,0.45)] sm:py-16">
            <span className="relative mx-auto flex h-3 w-3" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-500 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-green-500" />
            </span>
            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.3em] text-green-500">Muy pronto</p>
            <h2 className="mt-2 text-3xl font-extrabold uppercase tracking-tight sm:text-5xl">
              Ya vienen nuevas fechas
            </h2>
            <p className="mx-auto mt-4 max-w-md text-sm text-white/70">
              Estamos preparando los próximos shows. Síguenos en Instagram para enterarte primero.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <a
                href="https://www.instagram.com/tamehouse_/"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-green-500 px-6 py-3 text-xs font-bold uppercase tracking-widest text-black shadow-[0_0_30px_rgba(34,197,94,0.35)] transition-all hover:scale-105 hover:bg-green-400"
              >
                Seguir en Instagram
              </a>
              <Link
                href="/#tienda"
                className="rounded-full bg-white/5 px-6 py-3 text-xs font-bold uppercase tracking-widest text-white ring-1 ring-white/15 transition-colors hover:bg-white/10"
              >
                Ver el merch
              </Link>
            </div>
          </div>
        )}

        {anteriores.length > 0 && (
          <RevealOnScroll className="mt-16 sm:mt-20">
            <TituloSeccion antetitulo="Así se vivió" titulo="Shows anteriores" />
            <div className="flex flex-col gap-6">
              {anteriores.map((show) => (
                <ShowCard key={show.id} show={show} pasado />
              ))}
            </div>
          </RevealOnScroll>
        )}
      </div>
    </div>
  );
}
