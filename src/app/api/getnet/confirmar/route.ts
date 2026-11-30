import { NextResponse } from "next/server";
import { procesarConfirmacionPedido } from "@/lib/pedidos";

// Endpoint interno -- lo llama el cron de limpieza de pedidos
// pendientes (netlify/functions/limpiar-pedidos-pendientes.ts) para
// forzar una nueva consulta a Getnet sobre un pedido abandonado.
// Protegido con un secreto compartido para que no sea un oráculo
// público que fuerce consultas a Getnet sobre cualquier pedido.
export async function POST(request: Request) {
  const secreto = process.env.GETNET_CRON_SECRET;
  if (!secreto || request.headers.get("x-cron-secret") !== secreto) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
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

  try {
    await procesarConfirmacionPedido(pedidoId);
    return NextResponse.json({ status: "ok" });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "No se pudo procesar el pedido." },
      { status: 502 }
    );
  }
}
