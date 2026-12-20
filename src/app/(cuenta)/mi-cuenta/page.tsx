"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import TusDatos from "@/components/TusDatos";

type Perfil = {
  nombre: string | null;
  telefono: string | null;
};

const inputClass =
  "h-11 w-full rounded-md border border-white/15 bg-white/5 px-4 text-sm text-white placeholder:text-white/40 outline-none focus:border-green-500/60";

export default function Page() {
  const [usuario, setUsuario] = useState<User | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [cargando, setCargando] = useState(true);

  const [editandoPerfil, setEditandoPerfil] = useState(false);
  const [nombreEdit, setNombreEdit] = useState("");
  const [telefonoEdit, setTelefonoEdit] = useState("");
  const [guardandoPerfil, setGuardandoPerfil] = useState(false);
  const [errorPerfil, setErrorPerfil] = useState<string | null>(null);

  const [cambiandoPassword, setCambiandoPassword] = useState(false);
  const [nuevaPassword, setNuevaPassword] = useState("");
  const [confirmarPassword, setConfirmarPassword] = useState("");
  const [guardandoPassword, setGuardandoPassword] = useState(false);
  const [errorPassword, setErrorPassword] = useState<string | null>(null);
  const [mensajePassword, setMensajePassword] = useState<string | null>(null);

  useEffect(() => {
    async function cargar() {
      const { data } = await supabase.auth.getUser();
      setUsuario(data.user);

      if (data.user) {
        const { data: perfilData } = await supabase
          .from("perfiles")
          .select("nombre, telefono")
          .eq("id", data.user.id)
          .single();
        setPerfil(perfilData);
        setNombreEdit(perfilData?.nombre ?? "");
        setTelefonoEdit(perfilData?.telefono ?? "");
      }

      setCargando(false);
    }

    cargar();
  }, []);

  async function guardarPerfil(e: FormEvent) {
    e.preventDefault();
    if (!usuario) return;
    setErrorPerfil(null);
    setGuardandoPerfil(true);

    const { error } = await supabase
      .from("perfiles")
      .update({ nombre: nombreEdit, telefono: telefonoEdit })
      .eq("id", usuario.id);

    if (error) {
      setErrorPerfil("No pudimos guardar los cambios.");
      setGuardandoPerfil(false);
      return;
    }

    setPerfil({ nombre: nombreEdit, telefono: telefonoEdit });
    setEditandoPerfil(false);
    setGuardandoPerfil(false);
  }

  async function cambiarPassword(e: FormEvent) {
    e.preventDefault();
    setErrorPassword(null);
    setMensajePassword(null);

    if (nuevaPassword !== confirmarPassword) {
      setErrorPassword("Las contraseñas no coinciden.");
      return;
    }
    if (nuevaPassword.length < 10) {
      setErrorPassword("La contraseña debe tener al menos 10 caracteres.");
      return;
    }

    setGuardandoPassword(true);
    const { error } = await supabase.auth.updateUser({ password: nuevaPassword });

    if (error) {
      setErrorPassword("No pudimos actualizar la contraseña.");
      setGuardandoPassword(false);
      return;
    }

    setMensajePassword("Contraseña actualizada.");
    setNuevaPassword("");
    setConfirmarPassword("");
    setCambiandoPassword(false);
    setGuardandoPassword(false);
  }

  if (cargando) {
    return <p className="text-sm text-white/50">Cargando...</p>;
  }

  return (
    <div>
      <h1 className="text-3xl font-extrabold uppercase tracking-tight">Mi cuenta</h1>
      <p className="mt-2 text-sm text-white/50">{usuario?.email}</p>

      {/* Perfil */}
      <div className="mt-8 rounded-lg border border-white/10 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-widest">Perfil</h2>
          {!editandoPerfil && (
            <button
              type="button"
              onClick={() => setEditandoPerfil(true)}
              className="text-sm font-medium underline hover:opacity-70"
            >
              Editar
            </button>
          )}
        </div>

        {editandoPerfil ? (
          <form onSubmit={guardarPerfil} className="mt-4 flex flex-col gap-3">
            {errorPerfil && <p className="text-sm text-red-400">{errorPerfil}</p>}
            <input
              type="text"
              placeholder="Nombre"
              maxLength={60}
              value={nombreEdit}
              onChange={(e) => setNombreEdit(e.target.value)}
              className={inputClass}
            />
            <input
              type="tel"
              placeholder="Teléfono"
              maxLength={20}
              value={telefonoEdit}
              onChange={(e) => setTelefonoEdit(e.target.value)}
              className={inputClass}
            />
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={guardandoPerfil}
                className="flex h-10 flex-1 items-center justify-center rounded-full bg-green-500 text-sm font-bold uppercase tracking-widest text-black transition-colors hover:bg-green-400 disabled:opacity-50 shadow-[0_0_30px_rgba(34,197,94,0.35)]"
              >
                {guardandoPerfil ? "Guardando..." : "Guardar"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditandoPerfil(false);
                  setNombreEdit(perfil?.nombre ?? "");
                  setTelefonoEdit(perfil?.telefono ?? "");
                  setErrorPerfil(null);
                }}
                className="flex h-10 flex-1 items-center justify-center rounded-md border border-white/20 text-sm font-medium text-white hover:border-green-500/60"
              >
                Cancelar
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-3 flex flex-col gap-1 text-sm text-white/60">
            <p>{perfil?.nombre || "Sin nombre"}</p>
            <p>{perfil?.telefono || "Sin teléfono"}</p>
          </div>
        )}
      </div>

      {/* Seguridad */}
      <div className="mt-6 rounded-lg border border-white/10 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-widest">Seguridad</h2>
          {!cambiandoPassword && (
            <button
              type="button"
              onClick={() => setCambiandoPassword(true)}
              className="text-sm font-medium underline hover:opacity-70"
            >
              Cambiar contraseña
            </button>
          )}
        </div>

        {cambiandoPassword ? (
          <form onSubmit={cambiarPassword} className="mt-4 flex flex-col gap-3">
            {errorPassword && <p className="text-sm text-red-400">{errorPassword}</p>}
            <input
              type="password"
              required
              minLength={10}
              placeholder="Nueva contraseña (mín. 10 caracteres)"
              maxLength={72}
              value={nuevaPassword}
              onChange={(e) => setNuevaPassword(e.target.value)}
              className={inputClass}
            />
            <input
              type="password"
              required
              minLength={10}
              placeholder="Confirmar contraseña"
              maxLength={72}
              value={confirmarPassword}
              onChange={(e) => setConfirmarPassword(e.target.value)}
              className={inputClass}
            />
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={guardandoPassword}
                className="flex h-10 flex-1 items-center justify-center rounded-full bg-green-500 text-sm font-bold uppercase tracking-widest text-black transition-colors hover:bg-green-400 disabled:opacity-50 shadow-[0_0_30px_rgba(34,197,94,0.35)]"
              >
                {guardandoPassword ? "Guardando..." : "Guardar"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCambiandoPassword(false);
                  setNuevaPassword("");
                  setConfirmarPassword("");
                  setErrorPassword(null);
                }}
                className="flex h-10 flex-1 items-center justify-center rounded-md border border-white/20 text-sm font-medium text-white hover:border-green-500/60"
              >
                Cancelar
              </button>
            </div>
          </form>
        ) : (
          <p className="mt-3 text-sm text-white/50">{mensajePassword ?? "••••••••"}</p>
        )}
      </div>

      {usuario && <TusDatos usuario={usuario} />}
    </div>
  );
}
