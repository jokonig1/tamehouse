// Lee de la base lo que necesitan los correos de un pedido y los envía.
// Sin "server-only" ni alias "@/...", para usarlo también desde las
// funciones de Netlify. Recibe el cliente de Supabase con la service
// role key (solo existe en el servidor).

import type { SupabaseClient } from "@supabase/supabase-js";
import { correosDelEquipo, enviarCorreo } from "./enviar";
import {
  correoAvisoPedidoNuevo,
  correoConfirmacionCompra,
  correoPedidoDespachado,
  type PedidoCorreo,
} from "./plantillas";

interface FilaPedido {
  id: string;
  created_at: string;
  total: number;
  costo_envio: number | null;
  descuento_aplicado: number | null;
  destinatario_nombre: string | null;
  destinatario_email: string | null;
  destinatario_telefono: string | null;
  modalidad_entrega: string | null;
  calle: string | null;
  numero: string | null;
  depto: string | null;
  comuna: string | null;
  sucursal_destino_nombre: string | null;
  sucursal_destino_direccion: string | null;
  servicio_envio: string | null;
  numero_seguimiento: string | null;
  tracking_url: string | null;
  pedido_items: {
    cantidad: number;
    precio_unitario: number;
    variantes: { talla: string | null; color: string | null; productos: { nombre: string } | null } | null;
  }[];
}

async function cargarPedido(admin: SupabaseClient, pedidoId: string): Promise<PedidoCorreo | null> {
  const { data, error } = await admin
    .from("pedidos")
    .select(
      "id, created_at, total, costo_envio, descuento_aplicado, destinatario_nombre, destinatario_email, destinatario_telefono, modalidad_entrega, calle, numero, depto, comuna, sucursal_destino_nombre, sucursal_destino_direccion, servicio_envio, numero_seguimiento, tracking_url, pedido_items(cantidad, precio_unitario, variantes(talla, color, productos(nombre)))"
    )
    .eq("id", pedidoId)
    .single();

  if (error || !data) {
    console.error("correo: no se pudo leer el pedido para el correo:", error?.message);
    return null;
  }
  const p = data as unknown as FilaPedido;
  return {
    id: p.id,
    createdAt: p.created_at,
    total: p.total,
    costoEnvio: p.costo_envio,
    descuento: p.descuento_aplicado,
    nombre: p.destinatario_nombre,
    email: p.destinatario_email,
    telefono: p.destinatario_telefono,
    modalidad: p.modalidad_entrega,
    calle: p.calle,
    numero: p.numero,
    depto: p.depto,
    comuna: p.comuna,
    sucursalNombre: p.sucursal_destino_nombre,
    sucursalDireccion: p.sucursal_destino_direccion,
    servicioEnvio: p.servicio_envio,
    numeroSeguimiento: p.numero_seguimiento,
    trackingUrl: p.tracking_url,
    items: (p.pedido_items ?? []).map((i) => ({
      nombre: i.variantes?.productos?.nombre ?? "Producto",
      talla: i.variantes?.talla ?? null,
      color: i.variantes?.color ?? null,
      cantidad: i.cantidad,
      precioUnitario: i.precio_unitario,
    })),
  };
}

// Cuando un pedido recién queda pagado: confirmación al cliente y aviso
// al equipo. Nunca lanza.
export async function enviarCorreosPedidoPagado(admin: SupabaseClient, pedidoId: string): Promise<void> {
  try {
    const pedido = await cargarPedido(admin, pedidoId);
    if (!pedido) return;
    const equipo = correosDelEquipo();
    await Promise.all([
      pedido.email ? enviarCorreo(correoConfirmacionCompra(pedido)) : Promise.resolve(false),
      equipo.length > 0 ? enviarCorreo(correoAvisoPedidoNuevo(pedido, equipo)) : Promise.resolve(false),
    ]);
  } catch (err) {
    console.error("correo: error enviando los correos del pedido pagado:", err instanceof Error ? err.message : err);
  }
}

// Cuando Chilexpress recibe el paquete (pasa a "despachado"). Nunca lanza.
export async function enviarCorreoPedidoDespachado(admin: SupabaseClient, pedidoId: string): Promise<void> {
  try {
    const pedido = await cargarPedido(admin, pedidoId);
    if (!pedido?.email) return;
    await enviarCorreo(correoPedidoDespachado(pedido));
  } catch (err) {
    console.error("correo: error enviando el correo de despacho:", err instanceof Error ? err.message : err);
  }
}
