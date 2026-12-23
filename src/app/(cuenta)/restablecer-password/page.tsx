"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";

const inputClass =
  "campo";

export default function Page() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function manejarSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== passwordConfirm) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    if (password.length < 10) {
      setError("La contraseña debe tener al menos 10 caracteres.");
      return;
    }

    setCargando(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });

    if (updateError) {
      setError("No pudimos actualizar la contraseña. El link puede haber expirado.");
      setCargando(false);
      return;
    }

    router.push("/mi-cuenta");
    router.refresh();
  }

  return (
    <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center luz-izq bg-negro px-4 py-12 text-hueso">
      <form onSubmit={manejarSubmit} className="w-full max-w-md rounded-[2rem] bg-carbon p-6 sm:p-10">
        <h1 className="titulo text-4xl">Nueva contraseña</h1>
        <p className="mt-2 text-sm text-humo">Elige una nueva contraseña para tu cuenta.</p>

        {error && <p className="mt-4 text-sm text-aviso">{error}</p>}

        <div className="mt-6 flex flex-col gap-3">
          <input
            type="password"
            required
            minLength={10}
            aria-label="Nueva contraseña (mín. 10 caracteres)"
            placeholder="Nueva contraseña (mín. 10 caracteres)"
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
          {cargando ? "Guardando..." : "Guardar contraseña"}
        </button>
      </form>
    </div>
  );
}
