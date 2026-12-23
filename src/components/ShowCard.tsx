import Image from "next/image";
import FondoDifuso from "@/components/FondoDifuso";
import { lugarShow, partesFecha, type Show } from "@/lib/shows";

// Franja de lado a lado con el afiche desenfocado de fondo. En los shows
// pasados el afiche está en blanco y negro, y vuelve a color con el mouse.
export default function ShowCard({ show, pasado = false }: { show: Show; pasado?: boolean }) {
  const { dia, mes, anio } = partesFecha(show.fecha);

  return (
    <li className="group sube relative isolate overflow-hidden rounded-[1.75rem] bg-carbon ring-1 ring-white/10">
      {show.imagen_url && (
        <FondoDifuso url={show.imagen_url} gris={pasado} className="-z-10 opacity-30" />
      )}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-6 p-5 sm:px-10 sm:py-8 lg:grid-cols-[13rem_minmax(0,1fr)_auto_auto] lg:gap-x-10">
        <p className="flex items-end gap-3 lg:block">
          <span className="titulo block text-7xl leading-[0.8]! tabular-nums text-lobo transition-transform duration-500 ease-out group-hover:-translate-y-1 lg:text-8xl">
            {dia}
          </span>
          <span className="block text-lg font-bold lg:mt-4">
            {mes} {anio}
          </span>
        </p>

        {show.imagen_url && (
          <div className="relative aspect-[4/5] w-24 rotate-2 overflow-hidden rounded-xl shadow-2xl ring-1 ring-white/15 transition-transform duration-500 ease-out will-change-transform group-hover:-rotate-2 group-hover:scale-105 sm:w-36 lg:order-3">
            <Image
              src={show.imagen_url}
              alt={`Afiche ${show.titulo}`}
              fill
              sizes="(min-width: 640px) 9rem, 6rem"
              className={`object-cover ${pasado ? "grayscale" : ""}`}
            />
            {pasado && (
              <Image
                src={show.imagen_url}
                alt=""
                fill
                sizes="(min-width: 640px) 9rem, 6rem"
                className="object-cover opacity-0 transition-opacity duration-500 ease-out will-change-[opacity] group-hover:opacity-100"
              />
            )}
          </div>
        )}

        <div className="col-span-2 lg:col-span-1">
          {pasado && <p className="mb-2 text-base text-white/75">Ya pasó</p>}
          <h3 className="titulo text-3xl break-words sm:text-5xl">{show.titulo}</h3>
          <p className="mt-3 text-base sm:text-lg">
            {lugarShow(show)}
            {show.hora && `, ${show.hora.slice(0, 5)} hrs`}
          </p>
        </div>

        {!pasado && show.link_entradas && (
          <a
            href={show.link_entradas}
            target="_blank"
            rel="noopener noreferrer"
            className="boton boton-principal col-span-2 lg:order-4 lg:col-span-1 lg:col-start-4"
          >
            Comprar entradas
          </a>
        )}
      </div>
    </li>
  );
}
