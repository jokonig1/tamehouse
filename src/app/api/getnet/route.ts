import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { crearSesionPago } from "@/lib/getnet";

// Crea la sesión de pago en Getnet para un pedido que ya existe en
// estado "pendiente_pago" (creado por crear_pedido_pendiente). Nunca
// se confía en un monto que venga del navegador: el total se lee del
// pedido guardado en la base de datos, no del body de esta request.
export async function POST(request: Request) {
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

  const supabase = await createSupabaseServerClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return NextResponse.json({ error: "Debes iniciar sesión para pagar." }, { status: 401 });
  }

  const admin = getSupabaseAdmin();
  const { data: pedido, error: errorPedido } = await admin
    .from("pedidos")
    .select("id, cliente_id, estado, total, destinatario_nombre, destinatario_email")
    .eq("id", pedidoId)
    .single();

  if (errorPedido || !pedido || pedido.cliente_id !== userData.user.id) {
    return NextResponse.json({ error: "Pedido no encontrado." }, { status: 404 });
  }

  if (pedido.estado !== "pendiente_pago") {
    return NextResponse.json({ error: "Este pedido ya no está pendiente de pago." }, { status: 409 });
  }

  const returnUrl = `${new URL(request.url).origin}/checkout/retorno?pedido=${pedido.id}`;

  // Getnet limita la referencia a 32 caracteres: el UUID con guiones
  // mide 36, sin guiones mide justo 32.
  const referencia = pedido.id.replace(/-/g, "");

  try {
    const { requestId, processUrl } = await crearSesionPago({
      referencia,
      descripcion: "Compra en Tamehouse",
      monto: pedido.total,
      returnUrl,
      compradorEmail: pedido.destinatario_email ?? "",
      compradorNombre: pedido.destinatario_nombre ?? "",
      ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "0.0.0.0",
      userAgent: request.headers.get("user-agent") ?? "",
    });

    await admin
      .from("pedidos")
      .update({ getnet_request_id: requestId, getnet_referencia: referencia })
      .eq("id", pedido.id);

    return NextResponse.json({ processUrl });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "No se pudo iniciar el pago con Getnet." },
      { status: 502 }
    );
  }
}
