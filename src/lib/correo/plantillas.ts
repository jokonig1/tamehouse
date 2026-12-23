// Plantillas de los correos de pedidos. HTML simple con estilos en
// línea (los programas de correo ignoran las hojas de estilo), y una
// versión en texto plano de cada uno.
//
// Igual que enviar.ts: sin "server-only" ni alias "@/...", para que las
// funciones de Netlify también puedan usarlas.

import type { Correo } from "./enviar";

export interface ItemCorreo {
  nombre: string;
  talla: string | null;
  color: string | null;
  cantidad: number;
  precioUnitario: number;
}

export interface PedidoCorreo {
  id: string;
  createdAt: string;
  total: number;
  costoEnvio: number | null;
  descuento: number | null;
  nombre: string | null;
  email: string | null;
  telefono: string | null;
  modalidad: string | null;
  calle: string | null;
  numero: string | null;
  depto: string | null;
  comuna: string | null;
  sucursalNombre: string | null;
  sucursalDireccion: string | null;
  servicioEnvio: string | null;
  numeroSeguimiento: string | null;
  trackingUrl: string | null;
  items: ItemCorreo[];
}

const precio = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" });

export function urlSitio(): string {
  return (process.env.URL ?? "https://tamehouse.netlify.app").replace(/\/$/, "");
}

// Todo texto que venga de la base (lo escribió un cliente) se escapa
// antes de entrar al HTML.
function e(texto: string | null | undefined): string {
  return (texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function numeroPedido(id: string): string {
  return id.slice(0, 8).toUpperCase();
}

function primerNombre(nombre: string | null): string {
  return (nombre ?? "").trim().split(/\s+/)[0] ?? "";
}

function detalleItem(i: ItemCorreo): string {
  return [i.talla && `Talla ${i.talla}`, i.color].filter(Boolean).join(" · ");
}

function entregaTexto(p: PedidoCorreo): string {
  if (p.modalidad === "sucursal") {
    return `Retiro en sucursal Chilexpress: ${p.sucursalNombre ?? ""}${p.sucursalDireccion ? `, ${p.sucursalDireccion}` : ""}`;
  }
  const direccion = [p.calle, p.numero].filter(Boolean).join(" ");
  return `Despacho a domicilio: ${direccion}${p.depto ? `, ${p.depto}` : ""}${p.comuna ? `, ${p.comuna}` : ""}`;
}

// Marco común: encabezado negro con el nombre de la tienda y una tarjeta blanca.
function marco(titulo: string, cuerpo: string): string {
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${e(titulo)}</title></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
<tr><td style="background:#000;padding:20px 28px;border-radius:12px 12px 0 0;">
<span style="color:#fff;font-size:18px;font-weight:bold;letter-spacing:2px;">TAMEHOUSE</span>
</td></tr>
<tr><td style="background:#fff;padding:28px;border-radius:0 0 12px 12px;font-size:15px;line-height:1.5;">
${cuerpo}
</td></tr>
<tr><td style="padding:16px 8px;font-size:12px;color:#71717a;text-align:center;">
Merchandising oficial de Aerstame · <a href="${urlSitio()}" style="color:#71717a;">${e(urlSitio().replace(/^https?:\/\//, ""))}</a>
</td></tr>
</table>
</td></tr>
</table>
</body></html>`;
}

function tablaItems(p: PedidoCorreo): string {
  const filas = p.items
    .map(
      (i) => `<tr>
<td style="padding:8px 0;border-bottom:1px solid #e4e4e7;">${e(i.nombre)}${detalleItem(i) ? `<br><span style="color:#71717a;font-size:13px;">${e(detalleItem(i))}</span>` : ""}</td>
<td style="padding:8px 0;border-bottom:1px solid #e4e4e7;text-align:center;color:#71717a;">×${i.cantidad}</td>
<td style="padding:8px 0;border-bottom:1px solid #e4e4e7;text-align:right;">${precio.format(i.precioUnitario * i.cantidad)}</td>
</tr>`
    )
    .join("");
  const extra = [
    p.descuento ? `<tr><td colspan="2" style="padding:6px 0;color:#71717a;">Descuento</td><td style="padding:6px 0;text-align:right;color:#71717a;">−${precio.format(p.descuento)}</td></tr>` : "",
    p.costoEnvio !== null ? `<tr><td colspan="2" style="padding:6px 0;color:#71717a;">Envío</td><td style="padding:6px 0;text-align:right;color:#71717a;">${precio.format(p.costoEnvio)}</td></tr>` : "",
  ].join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;margin:16px 0;">
${filas}${extra}
<tr><td colspan="2" style="padding:10px 0;font-weight:bold;">Total</td><td style="padding:10px 0;text-align:right;font-weight:bold;">${precio.format(p.total)}</td></tr>
</table>`;
}

function itemsTexto(p: PedidoCorreo): string {
  return p.items
    .map((i) => `- ${i.nombre}${detalleItem(i) ? ` (${detalleItem(i)})` : ""} x${i.cantidad}: ${precio.format(i.precioUnitario * i.cantidad)}`)
    .join("\n");
}

function boton(href: string, texto: string): string {
  return `<a href="${href}" style="display:inline-block;background:#000;color:#fff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:bold;font-size:14px;">${e(texto)}</a>`;
}

// 1. Al cliente, cuando Getnet confirma el pago.
export function correoConfirmacionCompra(p: PedidoCorreo): Correo {
  const n = numeroPedido(p.id);
  const hola = primerNombre(p.nombre);
  const cuerpo = `<h1 style="font-size:22px;margin:0 0 8px;">¡Gracias por tu compra${hola ? `, ${e(hola)}` : ""}!</h1>
<p style="margin:0 0 4px;">Recibimos tu pago y ya estamos preparando tu pedido.</p>
<p style="margin:0;color:#71717a;font-size:14px;">Pedido N.º ${n}</p>
${tablaItems(p)}
<p style="margin:0 0 4px;font-weight:bold;font-size:14px;">Entrega</p>
<p style="margin:0 0 20px;font-size:14px;color:#3f3f46;">${e(entregaTexto(p))}</p>
<p style="margin:0 0 20px;font-size:14px;color:#3f3f46;">Te vamos a avisar por correo cuando tu pedido vaya en camino, con el número de seguimiento.</p>
${boton(`${urlSitio()}/mi-cuenta/pedidos`, "Ver mi pedido")}`;
  return {
    para: [{ email: p.email ?? "", nombre: p.nombre }],
    asunto: `Recibimos tu pedido N.º ${n}`,
    html: marco(`Pedido ${n}`, cuerpo),
    texto: `¡Gracias por tu compra${hola ? `, ${hola}` : ""}!

Recibimos tu pago y ya estamos preparando tu pedido N.º ${n}.

${itemsTexto(p)}
${p.costoEnvio !== null ? `Envío: ${precio.format(p.costoEnvio)}\n` : ""}Total: ${precio.format(p.total)}

${entregaTexto(p)}

Te vamos a avisar cuando vaya en camino. Puedes ver tu pedido en ${urlSitio()}/mi-cuenta/pedidos`,
  };
}

// 2. Al equipo, cuando entra un pedido pagado.
export function correoAvisoPedidoNuevo(p: PedidoCorreo, para: Correo["para"]): Correo {
  const n = numeroPedido(p.id);
  const cuerpo = `<h1 style="font-size:22px;margin:0 0 8px;">Pedido nuevo: ${precio.format(p.total)}</h1>
<p style="margin:0;color:#71717a;font-size:14px;">Pedido N.º ${n} · pagado con Getnet</p>
${tablaItems(p)}
<p style="margin:0 0 4px;font-weight:bold;font-size:14px;">Cliente</p>
<p style="margin:0 0 16px;font-size:14px;color:#3f3f46;">${e(p.nombre)}<br>${e(p.email)}${p.telefono ? `<br>${e(p.telefono)}` : ""}</p>
<p style="margin:0 0 4px;font-weight:bold;font-size:14px;">Entrega</p>
<p style="margin:0 0 20px;font-size:14px;color:#3f3f46;">${e(entregaTexto(p))}${p.servicioEnvio ? `<br>Chilexpress ${e(p.servicioEnvio)}` : ""}</p>
${boton(`${urlSitio()}/admin/pedidos`, "Abrir en el panel")}`;
  return {
    para,
    asunto: `Pedido nuevo N.º ${n} — ${precio.format(p.total)}`,
    html: marco(`Pedido nuevo ${n}`, cuerpo),
    texto: `Pedido nuevo N.º ${n}: ${precio.format(p.total)}

${itemsTexto(p)}

Cliente: ${p.nombre ?? ""} · ${p.email ?? ""}${p.telefono ? ` · ${p.telefono}` : ""}
${entregaTexto(p)}

Panel: ${urlSitio()}/admin/pedidos`,
  };
}

// 3. Al cliente, cuando Chilexpress recibe el paquete.
export function correoPedidoDespachado(p: PedidoCorreo): Correo {
  const n = numeroPedido(p.id);
  const hola = primerNombre(p.nombre);
  const seguimiento = p.numeroSeguimiento
    ? `<p style="margin:0 0 4px;font-weight:bold;font-size:14px;">Número de seguimiento</p>
<p style="margin:0 0 20px;font-size:18px;letter-spacing:1px;">${e(p.numeroSeguimiento)}</p>`
    : "";
  const enlace = p.trackingUrl && /^https:\/\//.test(p.trackingUrl) ? p.trackingUrl : `${urlSitio()}/mi-cuenta/pedidos`;
  const cuerpo = `<h1 style="font-size:22px;margin:0 0 8px;">Tu pedido va en camino${hola ? `, ${e(hola)}` : ""}</h1>
<p style="margin:0 0 4px;">Chilexpress ya tiene tu pedido N.º ${n}.</p>
<p style="margin:0 0 20px;font-size:14px;color:#3f3f46;">${e(entregaTexto(p))}</p>
${seguimiento}
${boton(e(enlace), "Seguir mi envío")}`;
  return {
    para: [{ email: p.email ?? "", nombre: p.nombre }],
    asunto: `Tu pedido N.º ${n} va en camino`,
    html: marco(`Pedido ${n} en camino`, cuerpo),
    texto: `Tu pedido va en camino${hola ? `, ${hola}` : ""}.

Chilexpress ya tiene tu pedido N.º ${n}.
${entregaTexto(p)}
${p.numeroSeguimiento ? `Número de seguimiento: ${p.numeroSeguimiento}\n` : ""}
Sigue tu envío en ${enlace}`,
  };
}
