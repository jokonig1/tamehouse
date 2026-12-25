"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useHero } from "@/lib/hero";
import { useCart } from "@/lib/cart";
import { conVolver } from "@/lib/volver";

const NAV_LINKS = [
  { href: "/", label: "Tienda" },
  { href: "/musica", label: "Música" },
  { href: "/shows", label: "Shows" },
];

const LIMITE_NOMBRE = 14;

function truncarNombre(texto: string) {
  const primerNombre = texto.trim().split(/\s+/)[0] ?? texto;
  return primerNombre.length > LIMITE_NOMBRE
    ? `${primerNombre.slice(0, LIMITE_NOMBRE)}…`
    : primerNombre;
}

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [transparente, setTransparente] = useState(false);
  const [conSesion, setConSesion] = useState(false);
  const [nombre, setNombre] = useState<string | null>(null);
  const [esAdmin, setEsAdmin] = useState(false);
  const [menuAbierto, setMenuAbierto] = useState(false);
  const { logoOscuro } = useHero();
  const { items } = useCart();
  const enCarrito = items.reduce((suma, i) => suma + i.cantidad, 0);
  const transparenteVisual = transparente && !menuAbierto;
  // En celular la barra es siempre negra y va aparte, arriba de la foto,
  // para que el logo no la tape. Lo transparente es solo desde sm.
  const modoOscuro = transparenteVisual && logoOscuro;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- cierra el menú móvil al cambiar de ruta
    setMenuAbierto(false);
  }, [pathname]);

  useEffect(() => {
    async function cargarSesion(userId: string | undefined) {
      if (!userId) {
        setConSesion(false);
        setNombre(null);
        setEsAdmin(false);
        return;
      }
      setConSesion(true);
      const { data } = await supabase
        .from("perfiles")
        .select("nombre, rol")
        .eq("id", userId)
        .single();
      setNombre(data?.nombre ?? null);
      setEsAdmin(data?.rol === "admin");
    }

    supabase.auth.getUser().then(({ data }) => cargarSesion(data.user?.id));

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      cargarSesion(sesion?.user.id);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function cerrarSesion() {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  function irAlInicio(e: React.MouseEvent<HTMLAnchorElement>) {
    if (pathname === "/") {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function irATienda(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    document.getElementById("tienda")?.scrollIntoView({ behavior: "smooth" });
  }

  useEffect(() => {
    if (pathname !== "/") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sincroniza el fondo del header con la ruta actual
      setTransparente(false);
      return;
    }

    function actualizar() {
      const sentinela = document.getElementById("fin-hero");
      if (!sentinela) {
        setTransparente(false);
        return;
      }
      setTransparente(sentinela.getBoundingClientRect().top > 140);
    }

    actualizar();
    window.addEventListener("scroll", actualizar, { passive: true });
    window.addEventListener("resize", actualizar);
    return () => {
      window.removeEventListener("scroll", actualizar);
      window.removeEventListener("resize", actualizar);
    };
  }, [pathname]);

  return (
    <header
      className={`sticky top-0 z-20 transition-colors ${
        transparenteVisual ? "bg-negro sm:bg-transparent" : "bg-negro"
      } ${modoOscuro ? "text-white sm:text-black" : "text-white"}`}
    >
      <div
        className={`grid h-17 w-full grid-cols-3 items-center px-4 sm:h-20 sm:px-10 ${
          transparenteVisual ? "sm:pt-3" : ""
        }`}
      >
        <div className="flex items-center justify-start">
          <button
            type="button"
            aria-label={menuAbierto ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={menuAbierto}
            onClick={() => setMenuAbierto((v) => !v)}
            className="-ml-2.5 flex h-11 w-11 items-center justify-center lg:hidden"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              className="h-6 w-6"
            >
              {menuAbierto ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6L6 18" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>

          <nav
            className={`hidden gap-8 text-base font-semibold lg:flex ${
              transparenteVisual ? "-mt-3" : ""
            }`}
          >
            {NAV_LINKS.map((link) => {
              const activo = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={link.href === "/" ? irAlInicio : undefined}
                  className="relative inline-block pb-1 hover:opacity-70"
                >
                  {link.label}
                  <span
                    className={`absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-current transition-transform duration-300 ${
                      activo ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </Link>
              );
            })}
          </nav>
        </div>

        <Link
          href="/"
          aria-label="Tamehouse"
          className="relative flex h-14 w-28 items-center justify-center justify-self-center"
          onClick={irAlInicio}
        >
          <Image
            src="/images/logooficial.webp"
            alt="Tamehouse"
            width={244}
            height={256}
            className={`absolute left-1/2 top-1/2 h-15 w-auto -translate-x-1/2 -translate-y-1/2 sm:h-28 sm:-translate-y-[calc(50%-14px)] object-contain transition-opacity duration-500 ${
              transparenteVisual ? "opacity-100" : "opacity-0"
            }`}
            priority
          />
          <Image
            src="/images/logolobo1.webp"
            alt="Tamehouse"
            width={192}
            height={128}
            className={`absolute left-1/2 top-1/2 h-14 w-auto -translate-x-1/2 -translate-y-1/2 object-contain transition-opacity duration-500 ${
              transparenteVisual ? "opacity-0" : "opacity-100"
            }`}
            priority
          />
        </Link>

        <div
          className={`flex items-center justify-end gap-8 ${
            transparenteVisual ? "sm:-mt-3" : ""
          }`}
        >
          {conSesion ? (
            <div className="group relative hidden lg:block">
              <Link
                href="/mi-cuenta"
                className="flex items-center gap-1.5 text-base font-semibold hover:opacity-70"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  className="h-7 w-7"
                >
                  <circle cx="12" cy="8" r="3.5" />
                  <path strokeLinecap="round" d="M5 20c0-3.5 3-6 7-6s7 2.5 7 6" />
                </svg>
                {truncarNombre(nombre || "Mi cuenta")}
              </Link>

              <div className="invisible absolute right-0 top-full pt-2 opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                <div className="w-48 rounded-xl bg-grafito py-2 text-hueso shadow-[0_12px_32px_rgb(0_0_0/0.28)]">
                  {esAdmin && (
                    <Link
                      href="/admin/pedidos"
                      className="block px-4 py-2 text-sm hover:bg-white/10"
                    >
                      Panel admin
                    </Link>
                  )}
                  <Link href="/mi-cuenta" className="block px-4 py-2 text-sm hover:bg-white/10">
                    Mi cuenta
                  </Link>
                  <Link
                    href="/mi-cuenta/pedidos"
                    className="block px-4 py-2 text-sm hover:bg-white/10"
                  >
                    Mis pedidos
                  </Link>
                  <button
                    type="button"
                    onClick={cerrarSesion}
                    className="block w-full px-4 py-2 text-left text-sm hover:bg-white/10"
                  >
                    Cerrar sesión
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <Link
              href={conVolver("/login", pathname)}
              className="hidden items-center text-base font-semibold hover:opacity-70 lg:flex"
            >
              Ingresa
            </Link>
          )}
          <Link
            href="/#tienda"
            aria-label="Buscar"
            onClick={pathname === "/" ? irATienda : undefined}
            className="hover:opacity-70 lg:hidden"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              className="h-6 w-6"
            >
              <circle cx="11" cy="11" r="7" />
              <path strokeLinecap="round" d="m20 20-3.5-3.5" />
            </svg>
          </Link>
          <Link
            href="/carrito"
            aria-label={
              enCarrito === 0
                ? "Carrito"
                : `Carrito, ${enCarrito} ${enCarrito === 1 ? "producto" : "productos"}`
            }
            className="relative hover:opacity-70"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              className="h-6 w-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 7V6a6 6 0 1 1 12 0v1M3.5 7h17l-1.2 13.2a2 2 0 0 1-2 1.8H6.7a2 2 0 0 1-2-1.8L3.5 7Z"
              />
            </svg>
            {enCarrito > 0 && (
              <span
                aria-hidden="true"
                className={`absolute -right-2.5 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-bold leading-none ${
                  modoOscuro ? "bg-lobo text-negro sm:bg-black sm:text-white" : "bg-lobo text-negro"
                }`}
              >
                {enCarrito > 99 ? "99+" : enCarrito}
              </span>
            )}
          </Link>
        </div>
      </div>

      {menuAbierto && (
        <div className="absolute inset-x-0 top-full border-t border-white/15 bg-negro text-hueso lg:hidden">
          <nav className="flex flex-col px-4 py-4 text-2xl font-bold">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={link.href === "/" ? irAlInicio : undefined}
                className="border-b border-white/10 py-3 first:pt-0 last:border-b-0"
              >
                {link.label}
              </Link>
            ))}
            {conSesion ? (
              <>
                {esAdmin && (
                  <Link href="/admin/pedidos" className="border-b border-white/10 py-3">
                    Panel admin
                  </Link>
                )}
                <Link href="/mi-cuenta" className="border-b border-white/10 py-3">
                  Mi cuenta
                </Link>
                <Link href="/mi-cuenta/pedidos" className="border-b border-white/10 py-3">
                  Mis pedidos
                </Link>
                <button
                  type="button"
                  onClick={cerrarSesion}
                  className="py-3 text-left last:border-b-0"
                >
                  Cerrar sesión
                </button>
              </>
            ) : (
              <Link href={conVolver("/login", pathname)} className="py-3 last:border-b-0">
                Ingresa
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
