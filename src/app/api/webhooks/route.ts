import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { procesarConfirmacionPedido } from "@/lib/pedidos";
import { registrarError } from "@/lib/registro";
import { firmaNotificacionValida, type NotificacionGetnet } from "@/lib/getnet";

// Notificación asíncrona de Getnet. Primero se verifica la firma
// (firmaNotificacionValida): si no coincide, no vino de Getnet y se
// ignora. Aun con firma válida, el contenido no se usa para decidir el
// pago -- solo como aviso para consultar el estado real directo en
// Getnet, vía procesarConfirmacionPedido(). Si un aviso legítimo se
// llegara a ignorar, la limpieza automática (cada 15 min) igual
// confirma el pedido. Siempre responde 200 para que Getnet no
// reintente sin parar; los errores quedan en el log del servidor.
export async function POST(request: Request) {
  try {
    const datos = (await request.json()) as NotificacionGetnet;

    if (!firmaNotificacionValida(datos)) {
      registrarError("Notificación de Getnet con firma inválida o incompleta", null);
      return NextResponse.json({ status: "ok" });
    }

    const admin = getSupabaseAdmin();
    let pedidoId: string | null = null;

    // La referencia que enviamos a Getnet es el UUID del pedido sin
    // guiones, así que se busca por getnet_referencia o por requestId.
    if (datos.requestId != null) {
      const { data: pedido } = await admin
        .from("pedidos")
        .select("id")
        .eq("getnet_request_id", String(datos.requestId))
        .maybeSingle();
      pedidoId = pedido?.id ?? null;
    }

    if (!pedidoId && datos.reference != null) {
      const { data: pedido } = await admin
        .from("pedidos")
        .select("id")
        .eq("getnet_referencia", String(datos.reference))
        .maybeSingle();
      pedidoId = pedido?.id ?? null;
    }

    if (pedidoId) {
      await procesarConfirmacionPedido(pedidoId);
    }
  } catch (err) {
    registrarError("Error procesando notificación de Getnet", err);
  }

  return NextResponse.json({ status: "ok" });
}
