"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import EnlaceCuenta from "@/components/EnlaceCuenta";
import { supabase } from "@/lib/supabase";
import { volverDeLaUrl } from "@/lib/volver";

const inputClass =
  "campo";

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
            : "No pudimos crear la cuenta. Intenta de nuevo."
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
      <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center luz-izq bg-negro px-4 py-12 text-hueso">
        <div role="status" className="w-full max-w-md rounded-[2rem] bg-carbon p-6 sm:p-10">
          <h1 className="titulo text-4xl">Revisa tu correo</h1>
          <p className="mt-4 text-sm leading-relaxed text-humo">
            Te enviamos un link a{" "}
            <strong className="break-words font-semibold text-hueso">{email}</strong> para confirmar
            tu cuenta. {mensaje}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-humo">
            Puede tardar unos minutos. Si no lo ves, revisa la carpeta de spam.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center luz-izq bg-negro px-4 py-12 text-hueso">
      <form onSubmit={manejarSubmit} className="w-full max-w-md rounded-[2rem] bg-carbon p-6 sm:p-10">
        <h1 className="titulo text-4xl">Crear cuenta</h1>
        <p className="mt-2 text-sm text-humo">
          Regístrate para hacer seguimiento de tus pedidos.
        </p>

        {error && <p className="mt-4 text-sm text-aviso">{error}</p>}

        <div className="mt-6 flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              aria-label="Nombre"
              placeholder="Nombre"
              maxLength={60}
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className={inputClass}
            />
            <input
              type="text"
              required
              aria-label="Apellido"
              placeholder="Apellido"
              maxLength={60}
              value={apellido}
              onChange={(e) => setApellido(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex h-13 w-full items-center overflow-hidden rounded-xl border border-[#6b6b75] bg-negro focus-within:border-lobo focus-within:shadow-[inset_0_0_0_1px_var(--color-lobo)]">
            <input
              type="tel"
              required
              aria-label="Código de país"
              value={prefijo}
              onChange={(e) => setPrefijo(e.target.value)}
              className="h-full w-16 shrink-0 border-0 bg-transparent px-3 text-center text-base text-humo outline-none"
            />
            <span className="h-5 w-px shrink-0 bg-white/10" />
            <input
              type="tel"
              required
              aria-label="Teléfono"
              placeholder="Teléfono"
              maxLength={20}
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              className="h-full flex-1 border-0 bg-transparent px-3 text-base text-hueso placeholder:text-humo outline-none"
            />
          </div>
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
            minLength={10}
            aria-label="Contraseña (mín. 10 caracteres)"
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
            aria-label="Confirmar contraseña"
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
          className="boton boton-principal mt-6 w-full"
        >
          {cargando ? "Creando cuenta..." : "Crear cuenta"}
        </button>

        <p className="mt-4 text-sm leading-relaxed text-humo">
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

        <p className="mt-6 text-center text-sm text-humo">
          ¿Ya tienes cuenta?{" "}
          <EnlaceCuenta href="/login" className="font-medium text-hueso underline">
            Ingresa
          </EnlaceCuenta>
        </p>
      </form>
    </div>
  );
}
