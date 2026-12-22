"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import EnlaceCuenta from "@/components/EnlaceCuenta";
import { supabase } from "@/lib/supabase";
import { volverDeLaUrl } from "@/lib/volver";

const inputClass =
  "h-12 w-full rounded-md border border-white/15 bg-white/5 px-4 text-sm text-white placeholder:text-white/40 outline-none focus:border-green-500/60";

export default function Page() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  const [modoRecuperar, setModoRecuperar] = useState(false);
  const [emailRecuperar, setEmailRecuperar] = useState("");
  const [errorRecuperar, setErrorRecuperar] = useState<string | null>(null);
  const [mensajeRecuperar, setMensajeRecuperar] = useState<string | null>(null);
  const [enviandoRecuperar, setEnviandoRecuperar] = useState(false);

  async function manejarSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setCargando(true);

    // Si el servidor falla (o responde algo que no es JSON), se muestra
    // un error en vez de dejar el botón cargando para siempre.
    let respuesta: Response;
    let resultado: { error?: string; rol?: string };
    try {
      respuesta = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      resultado = await respuesta.json();
    } catch {
      setError("No se pudo ingresar. Intenta de nuevo en unos minutos.");
      setCargando(false);
      return;
    }

    if (!respuesta.ok) {
      setError(resultado.error ?? "No se pudo ingresar.");
      setCargando(false);
      return;
    }

    // Si venía del checkout, vuelve ahí para terminar la compra.
    router.push(volverDeLaUrl() ?? (resultado.rol === "admin" ? "/admin/pedidos" : "/mi-cuenta"));
    router.refresh();
  }

  async function manejarRecuperar(e: FormEvent) {
    e.preventDefault();
    setErrorRecuperar(null);
    setMensajeRecuperar(null);
    setEnviandoRecuperar(true);

    const { error: recuperarError } = await supabase.auth.resetPasswordForEmail(
      emailRecuperar,
      { redirectTo: `${window.location.origin}/restablecer-password` }
    );

    if (recuperarError) {
      setErrorRecuperar("No pudimos enviar el correo. Intentá de nuevo.");
      setEnviandoRecuperar(false);
      return;
    }

    setMensajeRecuperar("Te enviamos un correo con instrucciones para restablecer tu contraseña.");
    setEnviandoRecuperar(false);
  }

  if (modoRecuperar) {
    return (
      <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center bg-black px-6 text-white [color-scheme:dark]">
        <form onSubmit={manejarRecuperar} className="w-full max-w-sm">
          <h1 className="text-3xl font-extrabold uppercase tracking-tight">
            Recuperar contraseña
          </h1>
          <p className="mt-2 text-sm text-white/50">
            Ingresá tu correo y te mandamos instrucciones para restablecerla.
          </p>

          {errorRecuperar && <p className="mt-4 text-sm text-red-400">{errorRecuperar}</p>}
          {mensajeRecuperar && (
            <p className="mt-4 text-sm text-white/60">{mensajeRecuperar}</p>
          )}

          <div className="mt-6">
            <input
              type="email"
              required
              placeholder="Correo electrónico"
              maxLength={254}
              value={emailRecuperar}
              onChange={(e) => setEmailRecuperar(e.target.value)}
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={enviandoRecuperar}
            className="mt-6 flex h-12 w-full items-center justify-center rounded-full bg-green-500 text-sm font-bold uppercase tracking-widest text-black transition-colors hover:bg-green-400 disabled:opacity-50 shadow-[0_0_30px_rgba(34,197,94,0.35)]"
          >
            {enviandoRecuperar ? "Enviando..." : "Enviar instrucciones"}
          </button>

          <button
            type="button"
            onClick={() => setModoRecuperar(false)}
            className="mt-6 block w-full text-center text-sm font-medium text-white/50 hover:text-white"
          >
            ‹ Volver a ingresar
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center bg-black px-6 text-white [color-scheme:dark]">
      <form onSubmit={manejarSubmit} className="w-full max-w-sm">
        <h1 className="text-3xl font-extrabold uppercase tracking-tight">Ingresa</h1>
        <p className="mt-2 text-sm text-white/50">Accedé a tu cuenta para ver tus pedidos.</p>

        {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

        <div className="mt-6 flex flex-col gap-3">
          <input
            type="email"
            required
            placeholder="Correo electrónico"
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
          <input
            type="password"
            required
            placeholder="Contraseña"
            maxLength={72}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </div>

        <button
          type="button"
          onClick={() => setModoRecuperar(true)}
          className="mt-3 text-sm font-medium text-white/50 hover:text-white"
        >
          ¿Olvidaste tu contraseña?
        </button>

        <button
          type="submit"
          disabled={cargando}
          className="mt-6 flex h-12 w-full items-center justify-center rounded-full bg-green-500 text-sm font-bold uppercase tracking-widest text-black transition-colors hover:bg-green-400 disabled:opacity-50 shadow-[0_0_30px_rgba(34,197,94,0.35)]"
        >
          {cargando ? "Ingresando..." : "Ingresar"}
        </button>

        <p className="mt-6 text-center text-sm text-white/50">
          ¿No tenés cuenta?{" "}
          <EnlaceCuenta href="/registro" className="font-medium text-white underline">
            Regístrate
          </EnlaceCuenta>
        </p>
      </form>
    </div>
  );
}
