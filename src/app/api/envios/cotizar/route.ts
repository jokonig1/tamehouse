import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { getProveedorEnvio } from "@/lib/shipping";
import { comunaValida } from "@/lib/shipping/comunas";
import { armarPaquete, validarItems } from "@/lib/shipping/paquetes";
import { buscarSucursal } from "@/lib/shipping/sucursales";
import { registrarError } from "@/lib/registro";

// Tope de cotizaciones por usuario: cada cotización guarda una fila por
// opción (unas 3), así que 90 filas en 10 minutos son unas 30 cotizaciones.
const VENTANA_COTIZACION_MIN = 10;
const MAX_FILAS_COTIZACION = 90;

// Cotiza el envío del carrito hacia una comuna. Todo se calcula en el
// servidor: el peso y las medidas salen de la base, y cada opción se
// guarda en cotizaciones_envio. El checkout solo recibe el id de cada
// opción; crear_pedido_pendiente toma el precio desde esa tabla.
//
// Dos modalidades: "domicilio" (despacho a la casa del cliente) o
// "sucursal" (retira en una sucursal Chilexpress). En "sucursal" la
// sucursal se vuelve a buscar aquí en la tabla sucursales_chilexpress:
// el navegador solo manda su id y no puede inventar una dirección. Se
// cotiza hacia la dirección de la sucursal con un servicio normal.
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const { regionCode, comuna, items: itemsRaw, modalidad, sucursalCodigo } = (body ?? {}) as Record<string, unknown>;
  if (typeof regionCode !== "string" || typeof comuna !== "string" || !comunaValida(regionCode, comuna)) {
    return NextResponse.json({ error: "Elige una región y comuna válidas." }, { status: 400 });
  }
  if (modalidad !== "domicilio" && modalidad !== "sucursal") {
    return NextResponse.json({ error: "Elige despacho a domicilio o retiro en sucursal." }, { status: 400 });
  }
  if (modalidad === "sucursal" && (typeof sucursalCodigo !== "string" || !sucursalCodigo.trim())) {
    return NextResponse.json({ error: "Elige la sucursal donde quieres retirar." }, { status: 400 });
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

  // Límite por usuario: cada cotización consulta la API de Envia y
  // guarda filas en cotizaciones_envio. Sin tope, una sola cuenta podría
  // llamar en bucle y hacer que Envia bloquee la cuenta de la tienda.
  const desde = new Date(Date.now() - VENTANA_COTIZACION_MIN * 60 * 1000).toISOString();
  const { count: cotizacionesRecientes } = await admin
    .from("cotizaciones_envio")
    .select("id", { count: "exact", head: true })
    .eq("usuario_id", userData.user.id)
    .gte("created_at", desde);
  if ((cotizacionesRecientes ?? 0) >= MAX_FILAS_COTIZACION) {
    return NextResponse.json(
      { error: "Hiciste muchas cotizaciones seguidas. Espera unos minutos y vuelve a intentar." },
      { status: 429 }
    );
  }

  try {
    const paquete = await armarPaquete(admin, items);
    const proveedor = getProveedorEnvio();

    let sucursal = null;
    if (modalidad === "sucursal") {
      sucursal = await buscarSucursal(admin, String(sucursalCodigo), regionCode, comuna);
      if (!sucursal) {
        return NextResponse.json(
          { error: "Esa sucursal ya no está disponible en tu comuna. Elige otra." },
          { status: 400 }
        );
      }
    }

    const opciones = await proveedor.cotizar(
      sucursal ? { region: regionCode, comuna, calle: sucursal.calle, numero: sucursal.numero } : { region: regionCode, comuna },
      [paquete],
      modalidad
    );

    if (opciones.length === 0) {
      return NextResponse.json(
        {
          error:
            modalidad === "sucursal"
              ? "No pudimos cotizar el envío a esa sucursal. Prueba con otra o con despacho a domicilio."
              : "No encontramos despacho a domicilio para esa comuna. Prueba con retiro en sucursal o escríbenos.",
        },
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
          modalidad: o.modalidad,
          sucursal_codigo: sucursal?.codigo ?? null,
          sucursal_nombre: sucursal?.nombre ?? null,
          sucursal_calle: sucursal?.calle ?? null,
          sucursal_numero: sucursal?.numero ?? null,
          sucursal_direccion: sucursal?.direccion ?? null,
        }))
      )
      .select("id, courier, servicio, descripcion, precio, plazo, modalidad, sucursal_nombre, sucursal_direccion");

    if (error || !guardadas) {
      return NextResponse.json({ error: "No se pudo guardar la cotización." }, { status: 500 });
    }

    return NextResponse.json({
      opciones: guardadas.sort((a, b) => a.precio - b.precio),
    });
  } catch (err) {
    registrarError("Error cotizando envío", err);
    return NextResponse.json({ error: "No se pudo cotizar el envío. Intenta de nuevo." }, { status: 502 });
  }
}
