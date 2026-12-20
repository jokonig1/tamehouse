import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { getProveedorEnvio } from "@/lib/shipping";
import { armarPaquete } from "@/lib/shipping/paquetes";
import { registrarError } from "@/lib/registro";

// Genera la guía de un pedido pagado. SOLO admin: cada guía descuenta
// saldo real de Envia. Si no hay saldo (error 1110 de Envia) el pedido
// sigue pagado y queda con estado_guia = 'sin_saldo' para reintentar
// desde el panel después de recargar; nunca se toca el estado del pago.
export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }
  const { data: esAdmin } = await supabase.rpc("is_admin");
  if (esAdmin !== true) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }
  const { pedidoId } = (body ?? {}) as Record<string, unknown>;
  if (typeof pedidoId !== "string" || !pedidoId.trim()) {
    return NextResponse.json({ error: "Falta el pedido." }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  const { data: pedido, error } = await admin
    .from("pedidos")
    .select(
      "id, estado, estado_guia, courier, servicio_envio, region_code, comuna, calle, numero, depto, modalidad_entrega, sucursal_destino_nombre, destinatario_nombre, destinatario_telefono, destinatario_email, pedido_items(variante_id, cantidad)"
    )
    .eq("id", pedidoId)
    .single();

  if (error || !pedido) {
    return NextResponse.json({ error: "Pedido no encontrado." }, { status: 404 });
  }
  if (!["pagado", "preparando"].includes(pedido.estado)) {
    return NextResponse.json({ error: "Solo se generan guías de pedidos pagados." }, { status: 409 });
  }
  if (pedido.estado_guia === "generada") {
    return NextResponse.json({ error: "Este pedido ya tiene guía." }, { status: 409 });
  }
  if (!pedido.courier || !pedido.servicio_envio || !pedido.region_code) {
    return NextResponse.json(
      { error: "Este pedido no tiene courier cotizado (pedido antiguo): genera la guía a mano." },
      { status: 409 }
    );
  }

  try {
    const items = (pedido.pedido_items ?? []).map((i: { variante_id: string; cantidad: number }) => ({
      varianteId: i.variante_id,
      cantidad: i.cantidad,
    }));
    const paquete = await armarPaquete(admin, items);

    const resultado = await getProveedorEnvio().crearEnvio({
      referencia: pedido.id,
      courier: pedido.courier,
      servicio: pedido.servicio_envio,
      paquetes: [paquete],
      destino: {
        nombre: pedido.destinatario_nombre ?? "Cliente",
        telefono: pedido.destinatario_telefono ?? "",
        email: pedido.destinatario_email ?? "",
        calle: pedido.calle ?? "",
        numero: pedido.numero ?? "",
        depto: pedido.depto,
        comuna: pedido.comuna ?? "",
        region: pedido.region_code,
        // Retiro en sucursal: calle, número y comuna ya son los de la
        // sucursal; se agrega su nombre para que Chilexpress la deje ahí
        // (el nombre del cliente sigue siendo el destinatario).
        empresa:
          pedido.modalidad_entrega === "sucursal"
            ? `Sucursal Chilexpress ${pedido.sucursal_destino_nombre ?? ""}`.trim()
            : null,
      },
    });

    if (!resultado.ok) {
      await admin
        .from("pedidos")
        .update({ estado_guia: resultado.motivo, error_guia: resultado.mensaje })
        .eq("id", pedido.id);
      return NextResponse.json(
        {
          error:
            resultado.motivo === "sin_saldo"
              ? "No hay saldo en Envia. Recarga y vuelve a intentar; el pedido sigue pagado."
              : resultado.mensaje,
          motivo: resultado.motivo,
        },
        { status: resultado.motivo === "sin_saldo" ? 402 : 502 }
      );
    }

    const { envio } = resultado;
    const { error: errorUpdate } = await admin
      .from("pedidos")
      .update({
        estado_guia: "generada",
        error_guia: null,
        numero_seguimiento: envio.numeroSeguimiento,
        etiqueta_url: envio.etiquetaUrl,
        tracking_url: envio.trackingUrl,
        costo_envio_real: envio.costoReal,
        envio_id: envio.envioId,
        guia_generada_en: new Date().toISOString(),
      })
      .eq("id", pedido.id);

    if (errorUpdate) {
      // La guía YA se cobró: hay que dejar el seguimiento a la vista para
      // copiarlo a mano y no generar otra.
      return NextResponse.json(
        {
          error: `La guía se generó (seguimiento ${envio.numeroSeguimiento}) pero no se pudo guardar en el pedido. Cópiala a mano; NO la generes de nuevo.`,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ envio });
  } catch (err) {
    registrarError("Error generando guía", err);
    const mensaje = err instanceof Error ? err.message : "No se pudo generar la guía.";
    await admin.from("pedidos").update({ estado_guia: "error", error_guia: mensaje }).eq("id", pedido.id);
    return NextResponse.json({ error: mensaje }, { status: 502 });
  }
}
