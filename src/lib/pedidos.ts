import "server-only";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { consultarEstadoSesion } from "@/lib/getnet";
import { enviarCorreosPedidoPagado } from "@/lib/correo/pedido";

// Punto único donde se decide si un pedido pendiente quedó pagado o
// fallido. Lo llaman tres caminos distintos -- la página de retorno
// del checkout, el webhook de Getnet y el cron de limpieza de
// pedidos abandonados -- y los tres convergen aquí para no duplicar
// la lógica ni confiar cada uno por su cuenta en datos sin verificar.
// Nunca se confía en el estado/monto que traiga el navegador o el
// payload del webhook: siempre se vuelve a consultar a Getnet
// directo, con nuestra propia auth, antes de tocar la base de datos.
// Llama una función de la base y lanza si falla. supabase-js no lanza
// por sí solo: devuelve { error }, y si no se revisa, un rechazo de la
// base (por ejemplo, monto que no coincide) pasa en silencio y el
// pedido queda pendiente para siempre.
async function llamarRpc(nombre: string, params: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await getSupabaseAdmin().rpc(nombre, params);
  if (error) {
    throw new Error(`${nombre} falló: ${error.message}`);
  }
  return data;
}

export async function procesarConfirmacionPedido(pedidoId: string): Promise<void> {
  const admin = getSupabaseAdmin();

  const { data: pedido, error } = await admin
    .from("pedidos")
    .select("id, estado, getnet_request_id")
    .eq("id", pedidoId)
    .single();

  if (error || !pedido) {
    throw new Error(`No se encontró el pedido ${pedidoId}.`);
  }

  if (pedido.estado !== "pendiente_pago") {
    return;
  }

  if (!pedido.getnet_request_id) {
    // La creación de la sesión de pago nunca llegó a completarse --
    // no hay nada que consultarle a Getnet, así que se da por fallido.
    await llamarRpc("fallar_pedido_pendiente", { p_pedido_id: pedidoId });
    return;
  }

  const { estado, montoPagado } = await consultarEstadoSesion(pedido.getnet_request_id);

  if (estado === "APPROVED") {
    // confirmar_pago_pedido devuelve true solo la primera vez que marca
    // el pedido como pagado (el retorno del navegador, el webhook y la
    // limpieza pueden llegar casi juntos): así los correos salen una
    // sola vez.
    const recienPagado = await llamarRpc("confirmar_pago_pedido", {
      p_pedido_id: pedidoId,
      p_referencia_getnet: pedido.getnet_request_id,
      p_monto_pagado: montoPagado,
    });
    if (recienPagado === true) {
      await enviarCorreosPedidoPagado(admin, pedidoId);
    }
  } else if (estado === "REJECTED") {
    await llamarRpc("fallar_pedido_pendiente", { p_pedido_id: pedidoId });
  }
  // PENDING: todavía no hay una respuesta definitiva de Getnet --
  // se deja el pedido como está para que una consulta posterior
  // (otro intento de retorno, webhook o el cron) lo resuelva.
}
