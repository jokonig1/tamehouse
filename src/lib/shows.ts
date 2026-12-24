import { supabase } from "@/lib/supabase";

export type Show = {
  id: string;
  fecha: string;
  hora: string | null;
  ciudad: string;
  lugar: string | null;
  link_entradas: string | null;
  imagen_url?: string | null;
  titulo: string;
};

export function partesFecha(fecha: string) {
  const partes = new Intl.DateTimeFormat("es-CL", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).formatToParts(new Date(fecha));
  const parte = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "";

  return {
    dia: parte("day"),
    mes: parte("month").replace(".", "").toLowerCase(),
    anio: parte("year"),
    semana: parte("weekday"),
  };
}

export function lugarShow(show: Show) {
  return [show.lugar, show.ciudad].filter(Boolean).join(", ");
}

export async function getProximosShows(limit?: number): Promise<Show[]> {
  let query = supabase
    .from("shows")
    .select("id, fecha, hora, ciudad, lugar, link_entradas, imagen_url, titulo")
    .gte("fecha", new Date().toISOString().slice(0, 10))
    .order("fecha", { ascending: true });

  if (limit) {
    query = query.limit(limit);
  }

  const { data } = await query;

  return data ?? [];
}

// Los últimos shows que ya pasaron (el más reciente primero), para
// mostrarlos cuando no hay fechas nuevas.
export async function getShowsAnteriores(limit = 2): Promise<Show[]> {
  const { data } = await supabase
    .from("shows")
    .select("id, fecha, hora, ciudad, lugar, link_entradas, imagen_url, titulo")
    .lt("fecha", new Date().toISOString().slice(0, 10))
    .order("fecha", { ascending: false })
    .limit(limit);

  return data ?? [];
}
