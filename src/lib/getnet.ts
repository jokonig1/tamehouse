import "server-only";
import { randomBytes, createHash, timingSafeEqual } from "crypto";

// Ambiente de pruebas de Getnet (Web Checkout, API clásica tipo
// PlacetoPay). Cuando lleguen las credenciales productivas, cambiar
// GETNET_BASE_URL en las variables de entorno de Netlify por
// https://checkout.getnet.cl -- no hay que tocar este archivo.
const BASE_URL = process.env.GETNET_BASE_URL ?? "https://checkout.test.getnet.cl";

interface GetnetAuth {
  login: string;
  tranKey: string;
  nonce: string;
  seed: string;
}

// El tranKey no es fijo: se calcula en cada request como
// Base64(SHA256(nonceCrudo + seed + secretKey)). GETNET_SECRET_KEY es
// esa clave secreta usada para el cálculo, no un tranKey estático.
function crearAuth(): GetnetAuth {
  const login = process.env.GETNET_LOGIN;
  const secretKey = process.env.GETNET_SECRET_KEY;
  if (!login) throw new Error("Falta configurar GETNET_LOGIN.");
  if (!secretKey) throw new Error("Falta configurar GETNET_SECRET_KEY.");

  const nonceCrudo = randomBytes(16).toString("hex");
  const seed = new Date().toISOString();
  const tranKey = createHash("sha256")
    .update(nonceCrudo + seed + secretKey)
    .digest("base64");

  return {
    login,
    tranKey,
    nonce: Buffer.from(nonceCrudo).toString("base64"),
    seed,
  };
}

interface SesionResponseApi {
  status?: { status?: string; message?: string };
  requestId?: number;
  processUrl?: string;
}

export interface CrearSesionPagoParams {
  referencia: string;
  descripcion: string;
  monto: number;
  returnUrl: string;
  compradorEmail: string;
  compradorNombre: string;
  ip: string;
  userAgent: string;
}

export async function crearSesionPago(
  params: CrearSesionPagoParams
): Promise<{ requestId: string; processUrl: string }> {
  const respuesta = await fetch(`${BASE_URL}/api/session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      auth: crearAuth(),
      locale: "es_CL",
      // Obligatorio: mínimo 5 minutos hacia adelante (manual v2.2).
      expiration: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      payment: {
        reference: params.referencia,
        description: params.descripcion,
        amount: { currency: "CLP", total: params.monto },
      },
      buyer: {
        email: params.compradorEmail,
        name: params.compradorNombre,
      },
      returnUrl: params.returnUrl,
      ipAddress: params.ip,
      userAgent: params.userAgent,
    }),
  });

  const datos = (await respuesta.json()) as SesionResponseApi;
  if (!respuesta.ok || datos.status?.status === "FAILED" || !datos.requestId || !datos.processUrl) {
    throw new Error(datos.status?.message || "No se pudo iniciar el pago con Getnet.");
  }

  return { requestId: String(datos.requestId), processUrl: datos.processUrl };
}

export type EstadoSesionGetnet = "APPROVED" | "REJECTED" | "PENDING";

// Monto de un intento de pago. Según el manual (consulta de una
// transacción), "amount" no trae "total" directo: trae "from" (monto
// solicitado), "to" (monto procesado por la entidad) y "factor".
interface MontoPagoGetnet {
  from?: { total?: number; currency?: string };
  to?: { total?: number; currency?: string };
  factor?: number;
  total?: number;
}

interface PagoGetnet {
  status?: { status?: string };
  amount?: MontoPagoGetnet;
}

interface ConsultaResponseApi {
  status?: { status?: string };
  request?: {
    payment?: PagoGetnet[];
  };
  // Según el manual, el arreglo de pagos viene al nivel superior;
  // se lee también dentro de "request" por si acaso.
  payment?: PagoGetnet[];
}

// Se prefiere "to" (lo que efectivamente procesó la entidad) y, si no
// viene, "from". "total" directo queda solo como respaldo.
function montoDelPago(pago: PagoGetnet | undefined): number {
  const monto = pago?.amount;
  const total = monto?.to?.total ?? monto?.from?.total ?? monto?.total;
  return typeof total === "number" ? Math.round(total) : 0;
}

// Consulta el estado real de una sesión directo en Getnet. Esta
// consulta -- firmada por nosotros con auth propio -- es la única
// fuente de verdad para confirmar un pago: no se confía en el estado
// que venga del navegador al volver del checkout ni en el contenido
// de la notificación asíncrona (ver procesarConfirmacionPedido en
// src/lib/pedidos.ts).
export async function consultarEstadoSesion(
  requestId: string
): Promise<{ estado: EstadoSesionGetnet; montoPagado: number; raw: unknown }> {
  const respuesta = await fetch(`${BASE_URL}/api/session/${encodeURIComponent(requestId)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ auth: crearAuth() }),
  });

  const datos = (await respuesta.json()) as ConsultaResponseApi;
  if (!respuesta.ok) {
    throw new Error("No se pudo consultar el estado del pago en Getnet.");
  }

  const pago = datos.payment?.[0] ?? datos.request?.payment?.[0];
  const estadoCrudo = pago?.status?.status ?? datos.status?.status;
  const estado: EstadoSesionGetnet =
    estadoCrudo === "APPROVED" ? "APPROVED" : estadoCrudo === "REJECTED" ? "REJECTED" : "PENDING";

  return { estado, montoPagado: montoDelPago(pago), raw: datos };
}

export interface NotificacionGetnet {
  requestId?: number | string;
  reference?: string;
  signature?: string;
  status?: { status?: string; date?: string };
}

// Verifica la firma de la notificación de Getnet. Según el manual (API
// Web Checkout 2.3, sección Notificación): signature =
// SHA-1(requestId + status.status + status.date + secretKey), en hex,
// concatenado sin separadores. Si no coincide, la notificación no vino
// de Getnet y se ignora.
export function firmaNotificacionValida(n: NotificacionGetnet): boolean {
  const secretKey = process.env.GETNET_SECRET_KEY;
  if (!secretKey || n.requestId == null || !n.signature || !n.status?.status || !n.status.date) {
    return false;
  }
  const texto = `${n.requestId}${n.status.status}${n.status.date}${secretKey}`;
  const recibida = n.signature.trim().toLowerCase();
  // El manual pide SHA-1; se acepta también SHA-256 por si Getnet
  // actualiza la API (otras versiones de esta misma plataforma lo usan).
  return ["sha1", "sha256"].some((algoritmo) => {
    const esperada = createHash(algoritmo).update(texto).digest("hex");
    return (
      recibida.length === esperada.length &&
      timingSafeEqual(Buffer.from(recibida), Buffer.from(esperada))
    );
  });
}
