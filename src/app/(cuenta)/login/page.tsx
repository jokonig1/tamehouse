"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import EnlaceCuenta from "@/components/EnlaceCuenta";
import { supabase } from "@/lib/supabase";
import { volverDeLaUrl } from "@/lib/volver";

const inputClass =
  "campo";

export default function Page() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  // Correo sin confirmar: se ofrece reenviar el link de confirmación.
  const [noConfirmado, setNoConfirmado] = useState(false);
  const [reenvio, setReenvio] = useState<"nada" | "enviando" | "enviado" | "error">("nada");

  const [modoRecuperar, setModoRecuperar] = useState(false);
  const [emailRecuperar, setEmailRecuperar] = useState("");
  const [errorRecuperar, setErrorRecuperar] = useState<string | null>(null);
  const [mensajeRecuperar, setMensajeRecuperar] = useState<string | null>(null);
  const [enviandoRecuperar, setEnviandoRecuperar] = useState(false);

  async function manejarSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNoConfirmado(false);
    setReenvio("nada");
    setCargando(true);

    // Si el servidor falla (o responde algo que no es JSON), se muestra
    // un error en vez de dejar el botón cargando para siempre.
    let respuesta: Response;
    let resultado: { error?: string; rol?: string; noConfirmado?: boolean };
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
      setNoConfirmado(resultado.noConfirmado === true);
      setCargando(false);
      return;
    }

    // Si venía del checkout, vuelve ahí para terminar la compra. Si no,
    // el cliente va a la tienda y el admin al panel.
    router.push(volverDeLaUrl() ?? (resultado.rol === "admin" ? "/admin/pedidos" : "/"));
    router.refresh();
  }

  async function reenviarConfirmacion() {
    setReenvio("enviando");
    const volver = volverDeLaUrl();
    const { error: reenvioError } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}${volver ?? "/mi-cuenta"}` },
    });
    setReenvio(reenvioError ? "error" : "enviado");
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
      setErrorRecuperar("No pudimos enviar el correo. Intenta de nuevo.");
      setEnviandoRecuperar(false);
      return;
    }

    setMensajeRecuperar("Te enviamos un correo con instrucciones para restablecer tu contraseña.");
    setEnviandoRecuperar(false);
  }

  if (modoRecuperar) {
    return (
      <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center luz-izq bg-negro px-4 py-12 text-hueso">
        <form onSubmit={manejarRecuperar} className="w-full max-w-md rounded-[2rem] bg-carbon p-6 sm:p-10">
          <h1 className="titulo text-4xl">
            Recuperar contraseña
          </h1>
          <p className="mt-2 text-sm text-humo">
            Ingresa tu correo y te mandamos instrucciones para restablecerla.
          </p>

          {errorRecuperar && <p className="mt-4 text-sm text-aviso">{errorRecuperar}</p>}
          {mensajeRecuperar && (
            <p className="mt-4 text-sm text-humo">{mensajeRecuperar}</p>
          )}

          <div className="mt-6">
            <input
              type="email"
              required
              aria-label="Correo electrónico"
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
            className="boton boton-principal mt-6 w-full"
          >
            {enviandoRecuperar ? "Enviando..." : "Enviar instrucciones"}
          </button>

          <button
            type="button"
            onClick={() => setModoRecuperar(false)}
            className="mt-6 block w-full text-center text-sm font-medium text-humo hover:text-hueso"
          >
            ‹ Volver a ingresar
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center luz-izq bg-negro px-4 py-12 text-hueso">
      <form onSubmit={manejarSubmit} className="w-full max-w-md rounded-[2rem] bg-carbon p-6 sm:p-10">
        <h1 className="titulo text-4xl">Ingresa</h1>
        <p className="mt-2 text-sm text-humo">Accede a tu cuenta para ver tus pedidos.</p>

        {error && <p className="mt-4 text-sm text-aviso">{error}</p>}
        {noConfirmado && (
          <div className="mt-3 text-sm">
            {reenvio === "enviado" ? (
              <p className="text-humo">Te mandamos un link nuevo. Ábrelo en este mismo navegador.</p>
            ) : (
              <button
                type="button"
                onClick={reenviarConfirmacion}
                disabled={reenvio === "enviando"}
                className="font-medium text-hueso underline disabled:opacity-60"
              >
                {reenvio === "enviando" ? "Enviando..." : "Mandarme un link nuevo"}
              </button>
            )}
            {reenvio === "error" && (
              <p className="mt-1 text-aviso">No pudimos enviarlo. Espera un minuto y vuelve a intentar.</p>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3">
          <input
            type="email"
            required
            aria-label="Correo electrónico"
            placeholder="Correo electrónico"
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
          <input
            type="password"
            required
            aria-label="Contraseña"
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
          className="mt-3 text-sm font-medium text-humo hover:text-hueso"
        >
          ¿Olvidaste tu contraseña?
        </button>

        <button
          type="submit"
          disabled={cargando}
          className="boton boton-principal mt-6 w-full"
        >
          {cargando ? "Ingresando..." : "Ingresar"}
        </button>

        <p className="mt-6 text-center text-sm text-humo">
          ¿No tienes cuenta?{" "}
          <EnlaceCuenta href="/registro" className="font-medium text-hueso underline">
            Regístrate
          </EnlaceCuenta>
        </p>
      </form>
    </div>
  );
}
