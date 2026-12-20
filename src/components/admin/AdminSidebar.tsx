"use client";

import { useEffect, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

function IconoDashboard() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]">
      <rect x="3" y="3" width="7" height="9" rx="1" />
      <rect x="14" y="3" width="7" height="5" rx="1" />
      <rect x="14" y="12" width="7" height="9" rx="1" />
      <rect x="3" y="16" width="7" height="5" rx="1" />
    </svg>
  );
}

function IconoPedidos() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]">
      <path d="M6 7h12l1 13H5L6 7Z" />
      <path d="M9 10V6a3 3 0 0 1 6 0v4" />
    </svg>
  );
}

function IconoProductos() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]">
      <path d="M20.5 12.5 12 21l-9-9L11.5 3.5H19a1.5 1.5 0 0 1 1.5 1.5v7.5Z" />
      <circle cx="15.5" cy="8.5" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

function IconoDescuentos() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]">
      <path d="M19 5 5 19" />
      <circle cx="7" cy="7" r="2.2" />
      <circle cx="17" cy="17" r="2.2" />
    </svg>
  );
}

function IconoMusica() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]">
      <path d="M9 18V5l11-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="17" cy="16" r="3" />
    </svg>
  );
}

function IconoShows() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]">
      <path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8Z" />
      <path d="M10 6v12" strokeDasharray="1.5 2" />
    </svg>
  );
}

function IconoPortada() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="M21 15.5 16 11l-8.5 8.5" />
    </svg>
  );
}

const enlaces: { href: string; label: string; icono: ReactNode }[] = [
  { href: "/admin/dashboard", label: "Dashboard", icono: <IconoDashboard /> },
  { href: "/admin/pedidos", label: "Pedidos", icono: <IconoPedidos /> },
  { href: "/admin/productos", label: "Productos", icono: <IconoProductos /> },
  { href: "/admin/descuentos", label: "Descuentos", icono: <IconoDescuentos /> },
  { href: "/admin/musica", label: "Música", icono: <IconoMusica /> },
  { href: "/admin/shows", label: "Shows", icono: <IconoShows /> },
  { href: "/admin/hero", label: "Portada", icono: <IconoPortada /> },
];

interface AdminSidebarProps {
  abierto: boolean;
  onCerrar: () => void;
}

export default function AdminSidebar({ abierto, onCerrar }: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  // Cierra el cajón (mobile) solo cuando cambia de página -- en
  // desktop es estático y esto no hace nada visible.
  useEffect(() => {
    onCerrar();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo debe reaccionar al cambio de ruta
  }, [pathname]);

  // Mismo cierre de sesión que el de la barra de celular.
  async function cerrarSesion() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <>
      {abierto && (
        <div
          onClick={onCerrar}
          aria-hidden="true"
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
        />
      )}

      <nav
        aria-label="Menú del panel"
        className={`fixed inset-y-0 left-0 z-40 flex w-64 max-w-[80vw] transform flex-col overflow-y-auto bg-black px-3 py-5 text-white transition-transform duration-200 ease-out md:w-60 md:max-w-none md:translate-x-0 md:transition-none ${
          abierto ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Link href="/admin/pedidos" className="mb-8 flex items-center gap-3 px-2">
          <Image
            src="/images/logolobo1.webp"
            alt=""
            width={64}
            height={64}
            className="h-11 w-11 object-contain"
          />
          <span className="leading-tight">
            <span className="block text-base font-semibold">Tamehouse</span>
            <span className="block text-sm text-white/50">Administración</span>
          </span>
        </Link>

        <ul className="space-y-0.5">
          {enlaces.map((enlace) => {
            const activo = pathname?.startsWith(enlace.href);
            return (
              <li key={enlace.href}>
                <Link
                  href={enlace.href}
                  aria-current={activo ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                    activo
                      ? "bg-white text-black"
                      : "text-white/65 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {enlace.icono}
                  {enlace.label}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-auto space-y-0.5 border-t border-white/10 pt-4">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-white/65 transition-colors hover:bg-white/10 hover:text-white"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]">
              <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1v-9.5Z" />
            </svg>
            Ver la tienda
          </Link>
          <button
            type="button"
            onClick={cerrarSesion}
            className="hidden w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-white/65 transition-colors hover:bg-white/10 hover:text-white md:flex"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]">
              <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
              <path d="M10 17l5-5-5-5M15 12H4" />
            </svg>
            Cerrar sesión
          </button>
        </div>
      </nav>
    </>
  );
}
