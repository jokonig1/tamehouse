import { NextResponse } from "next/server";
import { getProveedorEnvio } from "@/lib/shipping";
import { comunaValida } from "@/lib/shipping/comunas";

// Lista las sucursales Chilexpress (vía Envia) de una comuna donde el
// cliente puede retirar su pedido. Solo informa: al cotizar, el
// servidor vuelve a buscar la sucursal elegida para no confiar en lo
// que mande el navegador.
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
    const sucursales = await getProveedorEnvio().sucursales({ region: regionCode, comuna });
    return NextResponse.json({ sucursales });
  } catch (err) {
    console.error("Error listando sucursales:", err);
    return NextResponse.json({ error: "No se pudieron cargar las sucursales. Intenta de nuevo." }, { status: 502 });
  }
}
