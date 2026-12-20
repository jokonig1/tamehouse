import Image from "next/image";
import type { Show } from "@/lib/shows";

function partesFecha(fecha: string) {
  const partes = new Intl.DateTimeFormat("es-CL", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).formatToParts(new Date(fecha));

  const dia = partes.find((p) => p.type === "day")?.value ?? "";
  const mes = (partes.find((p) => p.type === "month")?.value ?? "").replace(".", "");
  const anio = partes.find((p) => p.type === "year")?.value ?? "";

  return { dia, mes: mes.toUpperCase(), anio };
}

export default function ShowCard({ show, pasado = false }: { show: Show; pasado?: boolean }) {
  const { dia, mes, anio } = partesFecha(show.fecha);
  const diaConCero = dia.padStart(2, "0");

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border bg-zinc-950/80 transition-all duration-500 ${
        pasado
          ? "border-white/10"
          : "border-white/10 hover:-translate-y-1 hover:border-green-500/50 hover:shadow-[0_20px_60px_-20px_rgba(34,197,94,0.5)]"
      }`}
    >
      {pasado && (
        <span className="absolute left-4 top-4 z-10 rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white/80 ring-1 ring-white/20 backdrop-blur">
          Show pasado
        </span>
      )}
      <span
        aria-hidden
        className={`pointer-events-none absolute -right-4 top-1/2 hidden -translate-y-1/2 select-none text-[13rem] leading-none font-black sm:block ${pasado ? "text-white/5" : "text-green-500/10"}`}
      >
        {diaConCero}
      </span>

      <div className="relative grid grid-cols-1 gap-8 p-6 sm:grid-cols-[220px_1fr] sm:p-10">
        <div className="relative mx-auto aspect-[3/4] w-full max-w-[220px] overflow-hidden rounded-lg bg-zinc-800 shadow-xl">
          {show.imagen_url ? (
            <Image
              src={show.imagen_url}
              alt={`Afiche ${show.titulo}`}
              fill
              sizes="220px"
              className={`object-cover transition-transform duration-700 group-hover:scale-105 ${pasado ? "grayscale" : ""}`}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-4 border border-white/10 p-6 text-center">
              <p className="text-2xl leading-none font-extrabold tracking-tight text-white uppercase">
                {show.titulo}
              </p>
              <div className="h-px w-10 bg-white/20" />
              <p className="text-sm font-medium tracking-widest text-white/60 uppercase">
                {show.ciudad}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-col justify-center">
          <span className={`text-xs font-semibold tracking-[0.3em] uppercase ${pasado ? "text-white/40" : "text-green-500"}`}>
            Tour Aerstame
          </span>
          <h2 className={`mt-1 leading-none font-extrabold tracking-tight uppercase ${pasado ? "text-3xl text-white/70 sm:text-5xl" : "text-4xl text-white sm:text-6xl"}`}>
            {show.titulo}
          </h2>

          <div className="mt-5 flex items-center gap-2 text-sm text-white/70">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              className="h-4 w-4 shrink-0"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21Z"
              />
              <circle cx="12" cy="9.5" r="2.5" />
            </svg>
            {show.lugar && <span className="font-semibold text-white">{show.lugar}</span>}
            <span>
              {show.lugar ? "·" : ""} {show.ciudad}
            </span>
          </div>

          <div className="mt-5 flex items-end gap-4">
            <div className="flex items-end gap-3">
              <span className={`text-6xl leading-none font-black ${pasado ? "text-white/60" : "text-green-500"}`}>{dia}</span>
              <div className="flex flex-col pb-1 text-sm leading-tight font-bold uppercase">
                <span className="text-white">{mes}</span>
                <span className="text-white/50">{anio}</span>
              </div>
            </div>

            {show.hora && (
              <>
                <div className="h-10 w-px bg-white/15" />
                <div className="flex flex-col pb-1 text-sm leading-tight font-bold uppercase">
                  <span className="text-white">{show.hora}</span>
                  <span className="text-white/50">Hrs</span>
                </div>
              </>
            )}
          </div>

          {show.link_entradas && !pasado && (
            <a
              href={show.link_entradas}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-green-500 px-6 py-3 text-sm font-bold tracking-wide text-black uppercase shadow-[0_0_30px_rgba(34,197,94,0.35)] transition-all hover:scale-105 hover:bg-green-400"
            >
              Comprar entradas
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                className="h-4 w-4"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
