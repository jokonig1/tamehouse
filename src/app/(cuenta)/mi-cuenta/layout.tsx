"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { vieneDeConfirmarCorreo } from "@/lib/volver";

const ENLACES = [
  { href: "/mi-cuenta", label: "Mi cuenta" },
  { href: "/mi-cuenta/pedidos", label: "Mis pedidos" },
];

export default function MiCuentaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [usuario, setUsuario] = useState<User | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUsuario(data.user);
      setCargando(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      setUsuario(sesion?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function cerrarSesion() {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  if (cargando) {
    return (
      <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center bg-black [color-scheme:dark]">
        <p className="text-sm text-white/50">Cargando...</p>
      </div>
    );
  }

  if (!usuario) {
    return (
      <div className="flex min-h-[calc(100vh-5rem)] flex-col items-center justify-center gap-4 bg-black text-white [color-scheme:dark]">
        <p className="px-6 text-center text-white/60">
          {vieneDeConfirmarCorreo()
            ? "Tu cuenta ya está confirmada. Solo falta que ingreses."
            : "Tienes que ingresar para ver tu cuenta."}
        </p>
        <Link
          href="/login"
          className="text-sm font-medium underline hover:opacity-70"
        >
          Ingresar
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-5rem)] w-full bg-black text-white [color-scheme:dark]">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-6 py-16 sm:flex-row">
        <aside className="shrink-0 sm:w-48">
          <nav className="flex gap-1 sm:flex-col">
            {ENLACES.map((enlace) => {
              const activo = pathname === enlace.href;
              return (
                <Link
                  key={enlace.href}
                  href={enlace.href}
                  className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    activo
                      ? "bg-green-500 text-white shadow-[0_0_30px_rgba(34,197,94,0.35)]"
                      : "text-white/60 hover:bg-white/10"
                  }`}
                >
                  {enlace.label}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={cerrarSesion}
              className="rounded-md px-3 py-2 text-left text-sm font-medium text-white/50 hover:bg-white/10 sm:mt-4"
            >
              Cerrar sesión
            </button>
          </nav>
        </aside>

        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
