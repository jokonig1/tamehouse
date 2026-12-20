"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

const inputClass =
  "h-11 w-full rounded-md border border-white/15 bg-white/5 px-4 text-sm text-white placeholder:text-white/40 outline-none focus:border-green-500/60";

// Derechos del titular (Ley 21.719 / ISO 27701): acceso y portabilidad
// ("Descargar mis datos") y supresión ("Eliminar mi cuenta").
export default function TusDatos({ usuario }: { usuario: User }) {
  const router = useRouter();
  const [descargando, setDescargando] = useState(false);
  const [errorDescarga, setErrorDescarga] = useState<string | null>(null);

  const [eliminando, setEliminando] = useState(false);
  const [confirmacion, setConfirmacion] = useState("");
  const [password, setPassword] = useState("");
  const [procesando, setProcesando] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState<string | null>(null);

  async function descargar() {
    setErrorDescarga(null);
    setDescargando(true);

    const [perfil, pedidos] = await Promise.all([
      supabase.from("perfiles").select("nombre, telefono, created_at").eq("id", usuario.id).maybeSingle(),
      supabase
        .from("pedidos")
        .select(
          "id, estado, total, costo_envio, descuento_aplicado, codigo_descuento, created_at, modalidad_entrega, direccion, comuna, region_code, calle, numero, depto, destinatario_nombre, destinatario_telefono, destinatario_email, sucursal_destino_nombre, sucursal_destino_direccion, courier, servicio_envio, tracking_url, pedido_items(cantidad, precio_unitario, variantes(talla, productos(nombre)))"
        )
        .eq("cliente_id", usuario.id)
        .order("created_at", { ascending: false }),
    ]);

    if (perfil.error || pedidos.error) {
      setErrorDescarga("No pudimos preparar tus datos. Intenta de nuevo.");
      setDescargando(false);
      return;
    }

    const datos = {
      generado_en: new Date().toISOString(),
      cuenta: {
        correo: usuario.email,
        creada_en: usuario.created_at,
        ultimo_inicio_de_sesion: usuario.last_sign_in_at,
      },
      perfil: perfil.data,
      pedidos: pedidos.data,
    };

    const blob = new Blob([JSON.stringify(datos, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = "mis-datos-tamehouse.json";
    enlace.click();
    URL.revokeObjectURL(url);
    setDescargando(false);
  }

  async function eliminar(e: FormEvent) {
    e.preventDefault();
    setErrorEliminar(null);
    if (confirmacion.trim().toUpperCase() !== "ELIMINAR") {
      setErrorEliminar('Escribe ELIMINAR para confirmar.');
      return;
    }
    setProcesando(true);

    let res: Response;
    try {
      res = await fetch("/api/cuenta/eliminar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
    } catch {
      setErrorEliminar("No pudimos conectar con el servidor. Intenta de nuevo.");
      setProcesando(false);
      return;
    }

    const datos = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErrorEliminar(datos.error ?? "No pudimos eliminar tu cuenta.");
      setProcesando(false);
      return;
    }

    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="mt-6 rounded-lg border border-white/10 p-6">
      <h2 className="text-sm font-semibold uppercase tracking-widest">Tus datos</h2>

      <p className="mt-3 text-sm text-white/60">
        Descarga una copia de tus datos personales y tus pedidos en un archivo.
      </p>
      {errorDescarga && <p className="mt-2 text-sm text-red-400">{errorDescarga}</p>}
      <button
        type="button"
        onClick={descargar}
        disabled={descargando}
        className="mt-3 text-sm font-medium underline hover:opacity-70 disabled:opacity-50"
      >
        {descargando ? "Preparando..." : "Descargar mis datos"}
      </button>

      <div className="mt-6 border-t border-white/10 pt-4">
        {!eliminando ? (
          <button
            type="button"
            onClick={() => setEliminando(true)}
            className="text-sm font-medium text-red-400 underline hover:opacity-70"
          >
            Eliminar mi cuenta
          </button>
        ) : (
          <form onSubmit={eliminar} className="flex flex-col gap-3">
            <p className="text-sm text-white/60">
              Se borrarán tu cuenta y tus datos de perfil. Esto no se puede deshacer. Por ley, los
              datos de tus pedidos se conservan solo para respaldar las ventas y atender garantías,
              sin quedar asociados a una cuenta.
            </p>
            {errorEliminar && <p className="text-sm text-red-400">{errorEliminar}</p>}
            <input
              type="password"
              required
              maxLength={72}
              placeholder="Tu contraseña"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
            <input
              required
              maxLength={20}
              placeholder="Escribe ELIMINAR para confirmar"
              value={confirmacion}
              onChange={(e) => setConfirmacion(e.target.value)}
              className={inputClass}
            />
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={procesando}
                className="flex h-10 flex-1 items-center justify-center rounded-md bg-red-600 text-sm font-semibold uppercase tracking-widest text-white transition-colors hover:bg-red-700 disabled:opacity-50"
              >
                {procesando ? "Eliminando..." : "Eliminar cuenta"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEliminando(false);
                  setPassword("");
                  setConfirmacion("");
                  setErrorEliminar(null);
                }}
                className="flex h-10 flex-1 items-center justify-center rounded-md border border-white/20 text-sm font-medium text-white hover:border-green-500/60"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
