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
  "campo";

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
    return <p className="text-sm text-humo">Cargando...</p>;
  }

  return (
    <div>
      <h1 className="titulo text-4xl">Mi cuenta</h1>
      <p className="mt-2 text-sm text-humo">{usuario?.email}</p>

      {/* Perfil */}
      <div className="mt-8 rounded-2xl border border-white/15 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Perfil</h2>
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
            {errorPerfil && <p className="text-sm text-aviso">{errorPerfil}</p>}
            <input
              type="text"
              aria-label="Nombre"
              placeholder="Nombre"
              maxLength={60}
              value={nombreEdit}
              onChange={(e) => setNombreEdit(e.target.value)}
              className={inputClass}
            />
            <input
              type="tel"
              aria-label="Teléfono"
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
                className="boton boton-principal flex-1"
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
                className="boton boton-linea flex-1"
              >
                Cancelar
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-3 flex flex-col gap-1 text-sm text-humo">
            <p>{perfil?.nombre || "Sin nombre"}</p>
            <p>{perfil?.telefono || "Sin teléfono"}</p>
          </div>
        )}
      </div>

      {/* Seguridad */}
      <div className="mt-6 rounded-2xl border border-white/15 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Seguridad</h2>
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
            {errorPassword && <p className="text-sm text-aviso">{errorPassword}</p>}
            <input
              type="password"
              required
              minLength={10}
              aria-label="Nueva contraseña (mín. 10 caracteres)"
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
              aria-label="Confirmar contraseña"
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
                className="boton boton-principal flex-1"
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
                className="boton boton-linea flex-1"
              >
                Cancelar
              </button>
            </div>
          </form>
        ) : (
          <p className="mt-3 text-sm text-humo">{mensajePassword ?? "••••••••"}</p>
        )}
      </div>

      {usuario && <TusDatos usuario={usuario} />}
    </div>
  );
}
