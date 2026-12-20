"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

interface AdminHeaderProps {
  onAbrirMenu: () => void;
}

export default function AdminHeader({ onAbrirMenu }: AdminHeaderProps) {
  const router = useRouter();

  async function cerrarSesion() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  // Solo en celular: en computador el logo y "Cerrar sesión" están en
  // la columna del menú.
  return (
    <header className="sticky top-0 z-20 bg-black text-white md:hidden">
      <div className="flex h-14 items-center justify-between px-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onAbrirMenu}
            aria-label="Abrir menú"
            className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-white/10"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              className="h-5 w-5"
            >
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <Link href="/admin/pedidos" aria-label="Tamehouse" className="flex items-center gap-2">
            <Image
              src="/images/logolobo1.webp"
              alt="Tamehouse"
              width={64}
              height={64}
              className="h-9 w-9 object-contain"
              priority
            />
            <span className="text-sm font-semibold">Panel</span>
          </Link>
        </div>

        <button
          type="button"
          onClick={cerrarSesion}
          className="rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/10 hover:text-white"
        >
          Cerrar sesión
        </button>
      </div>
    </header>
  );
}
