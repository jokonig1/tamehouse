"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import EnlaceCuenta from "@/components/EnlaceCuenta";
import { supabase } from "@/lib/supabase";
import { volverDeLaUrl } from "@/lib/volver";

const inputClass =
  "h-12 w-full rounded-md border border-white/15 bg-white/5 px-4 text-sm text-white placeholder:text-white/40 outline-none focus:border-green-500/60";

export default function Page() {
  const router = useRouter();
  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [prefijo, setPrefijo] = useState("+569");
  const [telefono, setTelefono] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function manejarSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMensaje(null);

    if (password.length < 10) {
      setError("La contraseña debe tener al menos 10 caracteres.");
      return;
    }

    if (password !== passwordConfirm) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setCargando(true);
    const volver = volverDeLaUrl();

    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // A dónde lleva el link del correo de confirmación.
        emailRedirectTo: `${window.location.origin}${volver ?? "/mi-cuenta"}`,
        data: {
          nombre: `${nombre} ${apellido}`.trim(),
          telefono: `${prefijo} ${telefono}`.trim(),
        },
      },
    });

    if (signUpError) {
      setError(
        signUpError.message.includes("already registered")
          ? "Ese correo ya tiene una cuenta."
          : signUpError.status === 429
            ? "Hay muchos registros en este momento. Si ya lo intentaste, revisa tu correo (y el spam): puede que el link para confirmar tu cuenta ya te haya llegado. Si no, prueba de nuevo más tarde."
            : "No pudimos crear la cuenta. Intentá de nuevo."
      );
      setCargando(false);
      return;
    }

    if (!data.session) {
      setMensaje(
        volver
          ? "Ábrelo en este mismo navegador y vuelves a tu compra."
          : "Ábrelo para terminar de crear tu cuenta."
      );
      setCargando(false);
      return;
    }

    router.push(volver ?? "/mi-cuenta");
    router.refresh();
  }

  // Con la cuenta creada se reemplaza el formulario: si quedara a la
  // vista, el cliente volvería a apretar el botón y vería un error.
  if (mensaje) {
    return (
      <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center bg-black px-6 py-12 text-white">
        <div role="status" className="w-full max-w-sm">
          <h1 className="text-3xl font-extrabold uppercase tracking-tight">Revisa tu correo</h1>
          <p className="mt-4 text-sm leading-relaxed text-white/75">
            Te enviamos un link a{" "}
            <strong className="break-words font-semibold text-white">{email}</strong> para confirmar
            tu cuenta. {mensaje}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-white/60">
            Puede tardar unos minutos. Si no lo ves, revisa la carpeta de spam.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center bg-black px-6 py-12 text-white [color-scheme:dark]">
      <form onSubmit={manejarSubmit} className="w-full max-w-sm">
        <h1 className="text-3xl font-extrabold uppercase tracking-tight">Crear cuenta</h1>
        <p className="mt-2 text-sm text-white/50">
          Registrate para hacer seguimiento de tus pedidos.
        </p>

        {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

        <div className="mt-6 flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Nombre"
              maxLength={60}
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className={inputClass}
            />
            <input
              type="text"
              required
              placeholder="Apellido"
              maxLength={60}
              value={apellido}
              onChange={(e) => setApellido(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex h-12 w-full items-center overflow-hidden rounded-md border border-white/15 bg-white/5 focus-within:border-green-500/60">
            <input
              type="tel"
              required
              aria-label="Código de país"
              value={prefijo}
              onChange={(e) => setPrefijo(e.target.value)}
              className="h-full w-16 shrink-0 border-0 bg-transparent px-3 text-center text-sm text-white/40 outline-none"
            />
            <span className="h-5 w-px shrink-0 bg-white/10" />
            <input
              type="tel"
              required
              placeholder="Teléfono"
              maxLength={20}
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              className="h-full flex-1 border-0 bg-transparent px-3 text-sm text-white placeholder:text-white/40 outline-none"
            />
          </div>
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
            minLength={10}
            placeholder="Contraseña (mín. 10 caracteres)"
            maxLength={72}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
          <input
            type="password"
            required
            minLength={10}
            placeholder="Confirmar contraseña"
            maxLength={72}
            value={passwordConfirm}
            onChange={(e) => setPasswordConfirm(e.target.value)}
            className={inputClass}
          />
        </div>

        <button
          type="submit"
          disabled={cargando}
          className="mt-6 flex h-12 w-full items-center justify-center rounded-full bg-green-500 text-sm font-bold uppercase tracking-widest text-black transition-colors hover:bg-green-400 disabled:opacity-50 shadow-[0_0_30px_rgba(34,197,94,0.35)]"
        >
          {cargando ? "Creando cuenta..." : "Crear cuenta"}
        </button>

        <p className="mt-4 text-xs leading-relaxed text-white/50">
          Al crear tu cuenta aceptas los{" "}
          <Link href="/politicas/terminos" target="_blank" className="underline">
            Términos del servicio
          </Link>{" "}
          y la{" "}
          <Link href="/politicas/privacidad" target="_blank" className="underline">
            Política de privacidad
          </Link>
          , y declaras ser mayor de 18 años o contar con la autorización de tu padre, madre o
          tutor legal.
        </p>

        <p className="mt-6 text-center text-sm text-white/50">
          ¿Ya tenés cuenta?{" "}
          <EnlaceCuenta href="/login" className="font-medium text-white underline">
            Ingresa
          </EnlaceCuenta>
        </p>
      </form>
    </div>
  );
}
