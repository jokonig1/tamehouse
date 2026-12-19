import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Sucursal } from "./types";

// Sucursales Chilexpress donde el cliente puede retirar su pedido.
// Envia no tiene el listado de sucursales de Chilexpress (lo confirmó
// su soporte el 18-12-2026), así que la lista la mantiene Aerstame en la
// tabla sucursales_chilexpress (ver schema.sql). Solo se muestran las
// activas.

interface FilaSucursal {
  id: string;
  nombre: string;
  calle: string;
  numero: string;
  comuna: string;
  region_code: string;
  referencia: string | null;
}

// Compara comunas sin tildes ni mayúsculas ("Ñuñoa" = "nunoa"), por si
// alguien la escribió distinto al cargar la tabla.
function normalizar(t: string): string {
  return t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function aSucursal(f: FilaSucursal): Sucursal {
  const calleNumero = [f.calle, f.numero].filter(Boolean).join(" ");
  return {
    codigo: f.id,
    nombre: f.nombre,
    calle: f.calle,
    numero: f.numero,
    comuna: f.comuna,
    direccion: [calleNumero, f.referencia, f.comuna].filter(Boolean).join(", "),
  };
}

export async function listarSucursales(
  supabase: SupabaseClient,
  regionCode: string,
  comuna: string
): Promise<Sucursal[]> {
  const { data, error } = await supabase
    .from("sucursales_chilexpress")
    .select("id, nombre, calle, numero, comuna, region_code, referencia")
    .eq("region_code", regionCode)
    .eq("activa", true)
    .order("nombre");

  if (error) throw new Error(`No se pudieron leer las sucursales: ${error.message}`);

  const buscada = normalizar(comuna);
  return ((data ?? []) as FilaSucursal[]).filter((f) => normalizar(f.comuna) === buscada).map(aSucursal);
}

// Busca una sucursal por id y verifica que sea de esa región y comuna:
// el navegador solo manda el id, la dirección sale siempre de la base.
export async function buscarSucursal(
  supabase: SupabaseClient,
  id: string,
  regionCode: string,
  comuna: string
): Promise<Sucursal | null> {
  const lista = await listarSucursales(supabase, regionCode, comuna);
  return lista.find((s) => s.codigo === id) ?? null;
}
