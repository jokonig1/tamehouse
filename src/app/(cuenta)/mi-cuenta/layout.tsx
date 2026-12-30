"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { linkDeCorreoInvalido, vieneDeConfirmarCorreo } from "@/lib/volver";

const ENLACES = [
  { href: "/mi-cuenta", label: "Mi cuenta" },
  { href: "/mi-cuenta/pedidos", label: "Mis pedidos" },
];

export default function MiCuentaLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [usuario, setUsuario] = useState<User | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      // Recién confirmó su correo y quedó con sesión: va a la tienda.
      if (data.user && vieneDeConfirmarCorreo()) {
        router.replace("/");
        return;
      }
      setUsuario(data.user);
      setCargando(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      setUsuario(sesion?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [router]);

  async function cerrarSesion() {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  if (cargando) {
    return (
      <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center bg-negro">
        <p className="text-sm text-humo">Cargando...</p>
      </div>
    );
  }

  if (!usuario) {
    const linkInvalido = linkDeCorreoInvalido();
    const confirmado = !linkInvalido && vieneDeConfirmarCorreo();
    return (
      <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center luz-izq bg-negro px-4 py-12 text-hueso">
        <div className="w-full max-w-md rounded-[2rem] bg-carbon p-6 text-center sm:p-10">
          <h1 className="titulo text-4xl">
            {linkInvalido ? "Este link ya no sirve" : confirmado ? "¡Cuenta confirmada!" : "Ingresa a tu cuenta"}
          </h1>
          <p className="mt-3 text-sm text-humo">
            {linkInvalido
              ? "El link venció o ya se usó. Si ya confirmaste tu cuenta, solo ingresa. Si no, ingresa con tu correo y contraseña y te ofrecemos mandarte un link nuevo."
              : confirmado
                ? "Tu correo quedó confirmado. Solo falta que ingreses."
                : "Tienes que ingresar para ver tu cuenta y tus pedidos."}
          </p>
          <Link href="/login" className="boton boton-principal mt-6 w-full">
            Ingresar
          </Link>
          <Link href="/" className="mt-4 block text-sm font-medium text-humo hover:text-hueso">
            Ir a la tienda
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-5xl flex-col gap-10 px-6 py-16 text-hueso sm:flex-row">
      <aside className="shrink-0 sm:w-48">
        <nav className="flex gap-1 sm:flex-col">
          {ENLACES.map((enlace) => {
            const activo = pathname === enlace.href;
            return (
              <Link
                key={enlace.href}
                href={enlace.href}
                className={`rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                  activo ? "bg-hueso text-negro" : "text-humo hover:bg-grafito"
                }`}
              >
                {enlace.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={cerrarSesion}
            className="rounded-xl px-3 py-2 text-left text-sm font-medium text-humo hover:bg-grafito sm:mt-4"
          >
            Cerrar sesión
          </button>
        </nav>
      </aside>

      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
