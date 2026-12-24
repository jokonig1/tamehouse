import Image from "next/image";
import Link from "next/link";
import AficheVivo from "@/components/AficheVivo";
import CuentaRegresiva from "@/components/CuentaRegresiva";
import FondoDifuso from "@/components/FondoDifuso";
import { Banda } from "@/components/Marquesina";
import ShowCard from "@/components/ShowCard";
import TituloAnimado from "@/components/TituloAnimado";
import { lugarShow, partesFecha, type Show } from "@/lib/shows";

const INSTAGRAM = "https://www.instagram.com/tamehouse_/";

// Focos que se mecen desde el techo del escenario.
function Focos() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <span className="haz left-[4%]" />
      <span className="haz left-[38%]" />
      <span className="haz left-[72%]" />
    </div>
  );
}

const PORTADA =
  "relative isolate flex min-h-[calc(100svh-5rem)] flex-col justify-center overflow-hidden bg-negro";
const ANCHO = "mx-auto w-full max-w-[120rem] px-4 sm:px-10";

function BotonInstagram({ principal = false }: { principal?: boolean }) {
  return (
    <a
      href={INSTAGRAM}
      target="_blank"
      rel="noopener noreferrer"
      className={`boton ${principal ? "boton-principal" : "boton-linea"}`}
    >
      Seguir en Instagram
    </a>
  );
}

function PortadaShow({ show }: { show: Show }) {
  const { dia, mes, anio, semana } = partesFecha(show.fecha);
  const lugar = lugarShow(show);

  return (
    <section className={PORTADA}>
      {show.imagen_url ? (
        <FondoDifuso url={show.imagen_url} className="deriva -z-20 opacity-55" />
      ) : (
        <Image
          src="/images/fotoinicio1.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className="deriva -z-20 object-cover object-[50%_top] opacity-60"
        />
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-negro/90 via-negro/60 to-negro/40" />
      <Focos />

      <div
        className={`${ANCHO} relative grid items-center gap-10 py-10 lg:py-8 ${
          show.imagen_url ? "lg:grid-cols-[minmax(0,1fr)_min(27rem,46svh)] lg:gap-16 xl:pr-32" : ""
        }`}
      >
        <div>
          <p className="flex items-end gap-4">
            <span className="titulo text-8xl leading-[0.76]! tabular-nums text-lobo sm:text-9xl">
              {dia}
            </span>
            <span className="text-lg font-bold leading-tight sm:text-xl">
              <span className="first-letter:uppercase inline-block">{semana}</span>
              <br />
              {mes} {anio}
              {show.hora && `, ${show.hora.slice(0, 5)} hrs`}
            </span>
          </p>
          <TituloAnimado
            texto={show.titulo}
            nivel="h1"
            className={`mt-6 ${
              show.titulo.length > 24 ? "text-4xl sm:text-6xl" : "text-5xl sm:text-7xl 2xl:text-8xl"
            }`}
          />
          <p className="mt-4 text-lg sm:text-xl">{lugar}</p>

          <div className="mt-7">
            <CuentaRegresiva fecha={show.fecha} hora={show.hora} />
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            {show.link_entradas ? (
              <a
                href={show.link_entradas}
                target="_blank"
                rel="noopener noreferrer"
                className="boton boton-principal"
              >
                Comprar entradas
              </a>
            ) : (
              <BotonInstagram principal />
            )}
            {lugar && (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lugar}, Chile`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="boton boton-linea"
              >
                Cómo llegar
              </a>
            )}
          </div>
        </div>

        {show.imagen_url && (
          <div className="order-first mx-auto w-[62%] max-w-72 lg:order-none lg:w-full lg:max-w-none">
            <AficheVivo url={show.imagen_url} titulo={show.titulo} />
          </div>
        )}
      </div>
    </section>
  );
}

function PortadaSinFechas() {
  return (
    <section className={`${PORTADA} justify-end!`}>
      <Image
        src="/images/fotoinicio1.webp"
        alt="Aerstame en el escenario"
        fill
        priority
        sizes="100vw"
        className="deriva -z-20 object-cover object-[22%_top]"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-negro via-negro/35 to-negro/20" />
      <Focos />
      <div className={`${ANCHO} relative pb-12 lg:pb-16 lg:pl-[44%]`}>
        <TituloAnimado
          texto="Ya vienen nuevas fechas"
          nivel="h1"
          className="max-w-[14ch] text-5xl sm:text-7xl 2xl:text-8xl"
        />
        <p className="mt-5 max-w-[42ch] text-lg">
          Por ahora no hay shows anunciados. Síguenos en Instagram para enterarte primero.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <BotonInstagram principal />
          <Link href="/#tienda" className="boton boton-linea">
            Ver la tienda
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function VistaShows({ shows, anteriores }: { shows: Show[]; anteriores: Show[] }) {
  const [proximo, ...resto] = shows;
  const palabras = proximo
    ? [
        "Aerstame en vivo",
        ...shows.slice(0, 6).map((s) => {
          const { dia, mes } = partesFecha(s.fecha);
          return `${dia} ${mes}, ${s.ciudad}`;
        }),
      ]
    : ["Aerstame en vivo", "Muy pronto", "Nuevas fechas"];

  return (
    <div className="bg-negro text-hueso">
      {proximo ? <PortadaShow show={proximo} /> : <PortadaSinFechas />}
      <Banda palabras={palabras} />

      {resto.length > 0 && (
        <section className={`${ANCHO} pt-14 sm:pt-20`}>
          <TituloAnimado texto="Más fechas" className="text-5xl 2xl:text-7xl" />
          <ul className="mt-8 grid gap-4 sm:gap-5">
            {resto.map((show) => (
              <ShowCard key={show.id} show={show} />
            ))}
          </ul>
        </section>
      )}

      {anteriores.length > 0 && (
        <section className={`${ANCHO} pt-14 sm:pt-20`}>
          <TituloAnimado texto="Shows anteriores" className="text-4xl sm:text-5xl 2xl:text-7xl" />
          <ul className="mt-8 grid gap-4 sm:gap-5">
            {anteriores.map((show) => (
              <ShowCard key={show.id} show={show} pasado />
            ))}
          </ul>
        </section>
      )}
      <div className="h-16 sm:h-20" />
    </div>
  );
}
