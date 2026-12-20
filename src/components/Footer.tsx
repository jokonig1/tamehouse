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

const REDES: { nombre: "instagram"; href: string }[] = [
  { nombre: "instagram", href: "https://www.instagram.com/tamehouse_/" },
];

export default function Footer() {
  return (
    <footer className="relative mt-auto overflow-hidden bg-black text-white/80">
      {/* Luz verde de escenario y línea de brillo en el borde superior. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-green-600 to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 h-64 w-[48rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-green-700/25 blur-[100px]" />
      <div className="relative mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-12 px-6 py-16 sm:grid-cols-4">
        <div className="col-span-2 sm:col-span-1">
          <p className="text-lg font-bold tracking-[0.2em] text-white uppercase">Tamehouse</p>

          <p className="mt-8 text-sm font-semibold text-white">Contacto</p>
          <a
            href="mailto:Ventastamehouse@gmail.com"
            className="group mt-3 flex w-fit items-center gap-3 text-sm hover:text-white"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-black transition-colors group-hover:bg-green-600 group-hover:text-white">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-4 w-4">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path strokeLinecap="round" strokeLinejoin="round" d="m3.5 6 8.5 7 8.5-7" />
              </svg>
            </span>
            Ventastamehouse@gmail.com
          </a>
        </div>

        <div>
          <p className="text-sm font-semibold text-white">Navegación</p>
          <ul className="mt-4 flex flex-col gap-3 text-sm">
            {NAVEGACION.map((enlace) => (
              <li key={enlace.href}>
                <Link href={enlace.href} className="transition-colors hover:text-green-400">
                  {enlace.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-white">Políticas</p>
          <ul className="mt-4 flex flex-col gap-3 text-sm">
            {POLITICAS.map((enlace) => (
              <li key={enlace.label}>
                <Link href={enlace.href} className="transition-colors hover:text-green-400">
                  {enlace.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-white">Nuestras redes</p>
          <div className="mt-4 flex gap-3">
            {REDES.map((red) => (
              <a
                key={red.nombre}
                href={red.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={red.nombre}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black transition-colors hover:bg-green-600 hover:text-white"
              >
                <IconoRedSocial nombre={red.nombre} />
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Marca grande de fondo, decorativa. */}
      <p
        aria-hidden="true"
        className="pointer-events-none relative select-none whitespace-nowrap text-center text-[18vw] font-extrabold uppercase leading-[0.8] tracking-tighter text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,0.12)] lg:text-[13rem]"
      >
        Tamehouse
      </p>

      <div className="relative border-t border-white/10 px-6 py-6 text-center text-xs text-white/50">
        © {new Date().getFullYear()} Tamehouse. Todos los derechos reservados.
        <br />
        Tienda operada por {identificacionEmpresa()}.
      </div>
    </footer>
  );
}
