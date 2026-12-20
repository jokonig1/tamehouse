import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { comunaValida } from "@/lib/shipping/comunas";
import { listarSucursales } from "@/lib/shipping/sucursales";
import { registrarError } from "@/lib/registro";

// Lista las sucursales Chilexpress de una comuna donde el cliente puede
// retirar su pedido (tabla sucursales_chilexpress, la mantiene
// Aerstame). Solo informa: al cotizar, el servidor vuelve a buscar la
// sucursal elegida para no confiar en lo que mande el navegador.
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const { regionCode, comuna } = (body ?? {}) as Record<string, unknown>;
  if (typeof regionCode !== "string" || typeof comuna !== "string" || !comunaValida(regionCode, comuna)) {
    return NextResponse.json({ error: "Elige una región y comuna válidas." }, { status: 400 });
  }

  try {
    const sucursales = await listarSucursales(getSupabaseAdmin(), regionCode, comuna);
    return NextResponse.json({ sucursales });
  } catch (err) {
    registrarError("Error listando sucursales", err);
    return NextResponse.json({ error: "No se pudieron cargar las sucursales. Intenta de nuevo." }, { status: 502 });
  }
}
