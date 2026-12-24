import Image from "next/image";
import Link from "next/link";
import { identificacionEmpresa } from "@/lib/empresa";

const NAVEGACION = [
  { href: "/", label: "Tienda" },
  { href: "/musica", label: "Música" },
  { href: "/shows", label: "Shows" },
];

const POLITICAS = [
  { href: "/politicas/devoluciones", label: "Política de devoluciones" },
  { href: "/politicas/envios", label: "Política de envíos" },
  { href: "/politicas/privacidad", label: "Política de privacidad" },
  { href: "/politicas/terminos", label: "Términos del servicio" },
];

function IconoRedSocial({ nombre }: { nombre: "instagram" }) {
  const paths: Record<typeof nombre, React.ReactNode> = {
    instagram: (
      <>
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" strokeWidth={1.5} />
        <circle cx="12" cy="12" r="3.8" fill="none" stroke="currentColor" strokeWidth={1.5} />
        <circle cx="17.2" cy="6.8" r="1.1" />
      </>
    ),
  };

  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
      {paths[nombre]}
    </svg>
  );
}

// Dos cuentas de Instagram: la de la tienda y la personal del artista.
const REDES: { nombre: "instagram"; href: string; usuario: string; descripcion: string; etiqueta: string }[] = [
  {
    nombre: "instagram",
    href: "https://www.instagram.com/tamehouse_/",
    usuario: "@tamehouse_",
    descripcion: "Tienda",
    etiqueta: "Instagram de la tienda",
  },
  {
    nombre: "instagram",
    href: "https://www.instagram.com/aerstame/",
    usuario: "@aerstame",
    descripcion: "Cuenta personal",
    etiqueta: "Instagram personal de Aerstame",
  },
];

const TITULO_COLUMNA = "text-base font-bold text-hueso";
const ENLACE =
  "inline-flex min-h-11 items-center transition-colors duration-150 hover:text-lobo lg:min-h-10";
const ICONO =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-hueso text-negro transition-colors duration-150";

export default function Footer() {
  return (
    // En computador llega hasta el menú, para que al final de la página no
    // quede asomada la barra de filtros a medio esconder.
    <footer className="relative mt-auto flex flex-col justify-between overflow-hidden bg-black text-white/80 lg:min-h-[min(calc(100svh-5rem),44rem)]">
      {/* Línea y luz de escenario en el borde de arriba. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lobo/80 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(50%_100%_at_50%_0%,rgb(168_211_232/0.18),transparent)]"
      />

      <div className="relative mx-auto grid w-full max-w-[90rem] grid-cols-2 gap-x-6 gap-y-10 px-4 pb-14 pt-14 sm:px-10 lg:pt-20 lg:grid-cols-[1.2fr_1fr_1fr_1.2fr]">
        <div className="col-span-2 lg:col-span-1">
          <Image
            src="/images/logooficial.webp"
            alt="Tame House"
            width={244}
            height={256}
            className="h-32 w-auto lg:h-44"
          />
        </div>

        <nav aria-label="Navegación">
          <p className={TITULO_COLUMNA}>Navegación</p>
          <ul className="mt-2 flex flex-col">
            {NAVEGACION.map((enlace) => (
              <li key={enlace.href}>
                <Link href={enlace.href} className={ENLACE}>
                  {enlace.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Políticas">
          <p className={TITULO_COLUMNA}>Políticas</p>
          <ul className="mt-2 flex flex-col">
            {POLITICAS.map((enlace) => (
              <li key={enlace.label}>
                <Link href={enlace.href} className={ENLACE}>
                  {enlace.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="col-span-2 lg:col-span-1">
          <p className={TITULO_COLUMNA}>Nuestras redes</p>
          <ul className="mt-3 flex flex-col gap-3">
            {REDES.map((red) => (
              <li key={red.href}>
                <a
                  href={red.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${red.etiqueta}: ${red.usuario}`}
                  className="group flex w-fit items-center gap-3 transition-colors duration-150 hover:text-hueso"
                >
                  <span className={`${ICONO} group-hover:bg-lobo`}>
                    <IconoRedSocial nombre={red.nombre} />
                  </span>
                  <span className="leading-tight">
                    <span className="block text-hueso">{red.usuario}</span>
                    <span className="block text-sm text-white/65">{red.descripcion}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <p className={`mt-8 ${TITULO_COLUMNA}`}>Contacto</p>
          <a
            href="mailto:Ventastamehouse@gmail.com"
            className="group mt-3 flex w-fit items-center gap-3 transition-colors duration-150 hover:text-hueso"
          >
            <span className={`${ICONO} group-hover:bg-lobo`}>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                aria-hidden="true"
                className="h-5 w-5"
              >
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path strokeLinecap="round" strokeLinejoin="round" d="m3.5 6 8.5 7 8.5-7" />
              </svg>
            </span>
            Ventastamehouse@gmail.com
          </a>
        </div>
      </div>

      <div>
        {/* Marca grande de fondo, decorativa. */}
        <p
          aria-hidden="true"
          className="titulo pointer-events-none relative select-none whitespace-nowrap text-center text-[11vw] uppercase leading-[0.76]! text-transparent [-webkit-text-stroke:1px_rgb(168_211_232/0.28)]"
        >
          Tamehouse
        </p>

        <div className="relative border-t border-white/15 px-4 py-6 text-center text-sm leading-relaxed text-white/65">
          © {new Date().getFullYear()} Tamehouse. Todos los derechos reservados.
          <br />
          Tienda operada por {identificacionEmpresa()}.
        </div>
      </div>
    </footer>
  );
}
