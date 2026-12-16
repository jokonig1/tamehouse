import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { getProveedorEnvio } from "@/lib/shipping";
import { comunaValida } from "@/lib/shipping/comunas";
import { armarPaquete, validarItems } from "@/lib/shipping/paquetes";

// Cotiza el envío del carrito hacia una comuna. Todo se calcula en el
// servidor: el peso y las medidas salen de la base, y cada opción se
// guarda en cotizaciones_envio. El checkout solo recibe el id de cada
// opción; crear_pedido_pendiente toma el precio desde esa tabla.
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const { regionCode, comuna, items: itemsRaw } = (body ?? {}) as Record<string, unknown>;
  if (typeof regionCode !== "string" || typeof comuna !== "string" || !comunaValida(regionCode, comuna)) {
    return NextResponse.json({ error: "Elige una región y comuna válidas." }, { status: 400 });
  }
  const items = validarItems(itemsRaw);
  if (!items) {
    return NextResponse.json({ error: "El carrito no es válido." }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return NextResponse.json({ error: "Debes iniciar sesión para cotizar el envío." }, { status: 401 });
  }

  const admin = getSupabaseAdmin();

  try {
    const paquete = await armarPaquete(admin, items);
    const proveedor = getProveedorEnvio();
    const opciones = (await proveedor.cotizar({ region: regionCode, comuna }, [paquete]))
      // Los servicios "a sucursal" (ej. Starken normal_sucursal) exigen
      // elegir la sucursal de destino; por ahora solo envío a domicilio.
      .filter((o) => !o.servicio.toLowerCase().includes("sucursal"));

    if (opciones.length === 0) {
      return NextResponse.json(
        { error: "No encontramos envíos disponibles para esa comuna. Escríbenos y lo coordinamos." },
        { status: 404 }
      );
    }

    const { data: guardadas, error } = await admin
      .from("cotizaciones_envio")
      .insert(
        opciones.map((o) => ({
          usuario_id: userData.user!.id,
          region_code: regionCode,
          comuna,
          proveedor: o.proveedor,
          courier: o.courier,
          servicio: o.servicio,
          descripcion: o.descripcion,
          precio: o.precio,
          plazo: o.plazo,
        }))
      )
      .select("id, courier, servicio, descripcion, precio, plazo");

    if (error || !guardadas) {
      return NextResponse.json({ error: "No se pudo guardar la cotización." }, { status: 500 });
    }

    return NextResponse.json({
      opciones: guardadas.sort((a, b) => a.precio - b.precio),
    });
  } catch (err) {
    console.error("Error cotizando envío:", err);
    return NextResponse.json({ error: "No se pudo cotizar el envío. Intenta de nuevo." }, { status: 502 });
  }
}
