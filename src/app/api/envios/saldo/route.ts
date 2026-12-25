import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { ETIQUETA_SALDO_ENVIA, obtenerSaldoEnvia } from "@/lib/shipping/saldo";
import { registrarError } from "@/lib/registro";

// Saldo de la cuenta de Envia. SOLO admin: la consulta se hace acá para
// que el token nunca llegue al navegador.
async function rechazarSiNoEsAdmin() {
  const supabase = await createSupabaseServerClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }
  const { data: esAdmin } = await supabase.rpc("is_admin");
  if (esAdmin !== true) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }
  return null;
}

async function responderSaldo() {
  try {
    return NextResponse.json(await obtenerSaldoEnvia());
  } catch (err) {
    registrarError("Saldo de Envia", err);
    return NextResponse.json({ error: "No disponible." }, { status: 502 });
  }
}

// Lo que se ve al abrir el dashboard (guardado hasta 10 minutos).
export async function GET() {
  return (await rechazarSiNoEsAdmin()) ?? responderSaldo();
}

// Botón "Actualizar": descarta lo guardado y consulta a Envia.
export async function POST() {
  const rechazo = await rechazarSiNoEsAdmin();
  if (rechazo) return rechazo;
  revalidateTag(ETIQUETA_SALDO_ENVIA, { expire: 0 });
  return responderSaldo();
}
