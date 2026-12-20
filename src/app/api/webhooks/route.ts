import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { procesarConfirmacionPedido } from "@/lib/pedidos";
import { registrarError } from "@/lib/registro";

interface NotificacionGetnet {
  requestId?: number | string;
  reference?: string;
}

// Notificación asíncrona de Getnet. No se confía en su contenido (el
// algoritmo de firma de esta versión de la API no está confirmado
// todavía) -- solo se usa como aviso para ir a consultar el estado
// real directo en Getnet, vía procesarConfirmacionPedido(). Siempre
// responde 200 para que Getnet no reintente sin parar si algo falla
// de nuestro lado; los errores quedan en el log del servidor.
export async function POST(request: Request) {
  try {
    const datos = (await request.json()) as NotificacionGetnet;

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
