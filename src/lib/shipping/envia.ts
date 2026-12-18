import "server-only";
import type {
  DireccionEnvio,
  ModalidadEntrega,
  EstadoEnvioNormalizado,
  EstadoSeguimiento,
  OpcionEnvio,
  PaqueteEnvio,
  ProveedorEnvio,
  ResultadoCrearEnvio,
  Sucursal,
} from "./types";

// Proveedor Envia.com (Shipping API). Formatos según la doc oficial:
//   https://docs.envia.com/reference/shipping-rates.md
//   https://docs.envia.com/reference/create-shipping-label.md
//   https://docs.envia.com/reference/track-shipments.md
//   https://docs.envia.com/docs/shipping-to-chile.md
//   https://docs.envia.com/docs/errors-shipping-api.md
// Ojo: la API devuelve casi todos los errores con HTTP 200 y
// meta: "error" -- hay que mirar "meta", no el status HTTP.

// Con "||" y no "??": si la variable existe pero quedó vacía (como en
// .env.example), igual se usa el sandbox en vez de una URL vacía.
const BASE_URL = process.env.ENVIA_BASE_URL || "https://api-test.envia.com";
const ES_SANDBOX = BASE_URL.includes("-test.");

// API de consultas de Envia (catálogos, sucursales). Otro host, uno
// por ambiente: queries.test.envia.com (sandbox) y queries.envia.com.
const QUERIES_URL =
  process.env.ENVIA_QUERIES_URL || (ES_SANDBOX ? "https://queries.test.envia.com" : "https://queries.envia.com");

// Código de error de Envia para "no hay saldo para cobrar la guía".
const ERROR_SIN_SALDO = 1110;

function token(): string {
  const t = process.env.ENVIA_API_TOKEN;
  if (!t) throw new Error("Falta configurar ENVIA_API_TOKEN.");
  return t;
}

// Couriers que se ofrecen al cliente (códigos de Envia). Aerstame
// trabaja solo con Chilexpress: es el valor por defecto. Además, en el
// panel de Envia conviene dejar activo solo Chilexpress.
function couriersPermitidos(): string[] {
  return (process.env.ENVIA_COURIERS || "chilexpress")
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);
}

// Precio mínimo (CLP) que se acepta de una cotización. Ningún envío
// nacional real cuesta menos; una cifra menor indica un error de la
// API o del sandbox. Configurable con ENVIO_PRECIO_MINIMO.
function precioMinimo(): number {
  // Solo en el sandbox se permite ENVIO_PRECIO_MINIMO=0, para probar el
  // checkout local (el sandbox cotiza Starken a $0 y Chilexpress a $60).
  if (ES_SANDBOX && process.env.ENVIO_PRECIO_MINIMO?.trim() === "0") return 0;
  const valor = Number(process.env.ENVIO_PRECIO_MINIMO);
  return Number.isFinite(valor) && valor > 0 ? valor : 1500;
}

// Origen del envío. Aerstame NO despacha desde una casa: deja todos los
// paquetes en una sucursal Chilexpress (drop-off). Por eso:
//   - ENVIO_ORIGEN_BRANCH_CODE (obligatorio fuera del sandbox) es el
//     código de esa sucursal (se obtiene con scripts/probar-envia.mjs).
//   - ENVIO_ORIGEN_CALLE/NUMERO/COMUNA/REGION son la dirección DE ESA
//     SUCURSAL (la API exige una dirección de origen igual).
//   - NOMBRE/TELEFONO/EMAIL/RUT son los datos del remitente (Aerstame).
function origen(): Record<string, unknown> {
  const requeridas = ["NOMBRE", "TELEFONO", "EMAIL", "CALLE", "NUMERO", "COMUNA", "REGION"] as const;
  const faltan = requeridas.filter((k) => !process.env[`ENVIO_ORIGEN_${k}`]);
  if (faltan.length > 0) {
    throw new Error(`Falta configurar la dirección de origen: ${faltan.map((k) => `ENVIO_ORIGEN_${k}`).join(", ")}.`);
  }
  const branchCode = process.env.ENVIO_ORIGEN_BRANCH_CODE;
  if (!branchCode && !ES_SANDBOX) {
    throw new Error("Falta configurar ENVIO_ORIGEN_BRANCH_CODE (sucursal Chilexpress donde se dejan los paquetes).");
  }
  return {
    name: process.env.ENVIO_ORIGEN_NOMBRE,
    phone: process.env.ENVIO_ORIGEN_TELEFONO,
    email: process.env.ENVIO_ORIGEN_EMAIL,
    street: process.env.ENVIO_ORIGEN_CALLE,
    number: process.env.ENVIO_ORIGEN_NUMERO,
    city: process.env.ENVIO_ORIGEN_COMUNA,
    state: process.env.ENVIO_ORIGEN_REGION,
    country: "CL",
    postalCode: "000",
    ...(process.env.ENVIO_ORIGEN_RUT ? { identificationNumber: process.env.ENVIO_ORIGEN_RUT } : {}),
    ...(branchCode ? { branchCode } : {}),
  };
}

function destinoApi(d: Partial<DireccionEnvio> & Pick<DireccionEnvio, "comuna" | "region">) {
  return {
    name: d.nombre ?? "Cliente",
    phone: d.telefono,
    email: d.email,
    street: d.calle ?? "",
    number: d.numero ?? "",
    ...(d.depto ? { reference: d.depto } : {}),
    city: d.comuna,
    state: d.region,
    country: "CL",
    postalCode: "000", // Chile no usa código postal, pero la API lo exige.
    ...(d.rut ? { identificationNumber: d.rut } : {}),
    // Retiro en sucursal: Envia entrega en la sucursal con este código.
    ...(d.sucursalCodigo ? { branchCode: d.sucursalCodigo } : {}),
  };
}

// ¿Este servicio de Envia entrega en sucursal (el cliente retira) en
// vez de a domicilio? En orden:
//   1. ENVIA_SERVICIOS_SUCURSAL: lista exacta de códigos (coma), si se
//      configuró (verlos con scripts/consultar-chilexpress-envia.mjs).
//   2. El campo "dropOff" de la cotización: en el sandbox (dic. 2026)
//      los servicios a domicilio vienen con dropOff=0 y el de entrega
//      en sucursal (Starken "normal_sucursal") con dropOff=2.
//   3. El nombre del servicio.
function esServicioSucursal(servicio: string, descripcion: string | undefined, dropOff: number | undefined): boolean {
  const lista = (process.env.ENVIA_SERVICIOS_SUCURSAL ?? "")
    .split(",")
    .map((c) => c.trim().toLowerCase())
    .filter(Boolean);
  if (lista.length > 0) return lista.includes(servicio.toLowerCase());
  if (dropOff === 2 || dropOff === 3) return true;
  return /sucursal|branch|ocurre|pickup|pick_up|retiro|oficina|office|pudo/i.test(`${servicio} ${descripcion ?? ""}`);
}

interface SucursalApi {
  branch_code?: string;
  branch_id?: string | number;
  reference?: string;
  address?: {
    street?: string;
    number?: string;
    city?: string;
    locality?: string;
    state?: string;
    address?: string;
    delivery?: boolean;
  };
}

function normalizarTexto(t: string): string {
  return t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function paquetesApi(paquetes: PaqueteEnvio[]) {
  return paquetes.map((p) => ({
    type: "box",
    content: p.contenido,
    amount: 1,
    declaredValue: p.valorDeclarado,
    weight: p.pesoKg,
    weightUnit: "KG",
    lengthUnit: "CM",
    dimensions: { length: p.largoCm, width: p.anchoCm, height: p.altoCm },
  }));
}

interface RespuestaEnvia<T> {
  meta?: string;
  data?: T[];
  error?: { code?: number; description?: string; message?: string };
}

async function llamar<T>(ruta: string, cuerpo: unknown, timeoutMs = 20000): Promise<RespuestaEnvia<T>> {
  const respuesta = await fetch(`${BASE_URL}${ruta}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const texto = await respuesta.text();
  try {
    return JSON.parse(texto) as RespuestaEnvia<T>;
  } catch {
    // 401 responde texto plano; un 5xx del courier puede responder HTML.
    return { meta: "error", error: { code: respuesta.status, message: texto.slice(0, 200) } };
  }
}

interface TarifaApi {
  carrier: string;
  service: string;
  serviceDescription?: string;
  deliveryEstimate?: string;
  totalPrice: number;
  currency: string;
  dropOff?: number;
}

interface GuiaApi {
  carrier: string;
  service: string;
  shipmentId?: number | string;
  trackingNumber: string;
  trackUrl?: string;
  label?: string;
  totalPrice?: number;
}

interface TrackApi {
  trackingNumber: string;
  status?: string;
  trackUrl?: string;
  eventHistory?: Array<{ description?: string }>;
}

function normalizarEstado(status: string | undefined): EstadoEnvioNormalizado {
  const s = (status ?? "").toLowerCase();
  if (!s) return "desconocido";
  if (s.includes("return")) return "devuelto";
  if (s.includes("delivered") && !s.includes("attempt")) return "entregado";
  if (s === "created") return "creado";
  if (s.includes("exception") || s.includes("lost") || s.includes("damage") || s.includes("attempt")) return "incidencia";
  return "en_transito";
}

export const proveedorEnvia: ProveedorEnvio = {
  nombre: "envia",

  async sucursales(destino) {
    const resultados = await Promise.all(
      couriersPermitidos().map(async (carrier) => {
        const params = new URLSearchParams({
          state: destino.region,
          locality: destino.comuna,
          type: "2", // 2 = sucursales donde se entregan paquetes al cliente
        });
        const respuesta = await fetch(`${QUERIES_URL}/branches/${carrier}/CL?${params}`, {
          headers: { Authorization: `Bearer ${token()}` },
          signal: AbortSignal.timeout(10000),
        });
        if (!respuesta.ok) throw new Error(`Envia respondió ${respuesta.status} al listar sucursales.`);
        const datos = (await respuesta.json()) as unknown;
        // La API responde un arreglo directo (a veces dentro de "data").
        const lista = Array.isArray(datos)
          ? datos
          : Array.isArray((datos as { data?: unknown })?.data)
          ? (datos as { data: unknown[] }).data
          : [];
        return lista as SucursalApi[];
      })
    );

    const comunaBuscada = normalizarTexto(destino.comuna);
    const todas = resultados.flat().filter((b) => b.address?.delivery !== false);
    // El filtro "locality" de Envia busca por texto (ej. "Santiago"
    // también trae "Santiago Centro"): se prefieren las de la comuna
    // exacta y, si ninguna calza, se muestran las que devolvió Envia.
    const exactas = todas.filter(
      (b) =>
        normalizarTexto(b.address?.city ?? "") === comunaBuscada ||
        normalizarTexto(b.address?.locality ?? "") === comunaBuscada
    );
    const vistas = new Set<string>();
    const sucursales: Sucursal[] = [];
    for (const b of exactas.length > 0 ? exactas : todas) {
      const codigo = b.branch_code ?? (b.branch_id != null ? String(b.branch_id) : "");
      if (!codigo || vistas.has(codigo)) continue;
      const comuna = b.address?.city ?? b.address?.locality ?? destino.comuna;
      vistas.add(codigo);
      const calle = b.address?.street ?? "";
      const numero = b.address?.number ?? "";
      sucursales.push({
        codigo,
        nombre: b.reference?.trim() || `Sucursal ${codigo}`,
        calle,
        numero,
        comuna,
        // Envia a veces trae el número dentro de "street" y "number" vacío.
        direccion: b.address?.address?.trim() || [[calle, numero].filter(Boolean).join(" "), comuna].filter(Boolean).join(", "),
      });
    }
    return sucursales.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  },

  async cotizar(destino, paquetes) {
    const couriers = couriersPermitidos();
    const modalidadPedida: ModalidadEntrega = destino.sucursalCodigo ? "sucursal" : "domicilio";
    const resultados = await Promise.all(
      couriers.map((carrier) =>
        llamar<TarifaApi>(
          "/ship/rate/",
          {
            origin: origen(),
            destination: destinoApi(destino),
            packages: paquetesApi(paquetes),
            shipment: { carrier, type: 1 },
            settings: { currency: "CLP" },
          },
          10000
        ).catch(() => null)
      )
    );

    const minimo = precioMinimo();
    const opciones: OpcionEnvio[] = [];
    for (const r of resultados) {
      if (!r || r.meta === "error" || !Array.isArray(r.data)) continue;
      for (const t of r.data) {
        // Moneda distinta o precio bajo el mínimo = cotización no
        // confiable (ej. el sandbox devuelve Chilexpress a $60 y Starken
        // a $0): se descarta para no cobrarle de menos al cliente.
        if (t.currency !== "CLP" || !(t.totalPrice >= minimo)) continue;
        // Solo servicios de la modalidad elegida: a domicilio no se
        // ofrece un servicio "a sucursal" y viceversa.
        const modalidad: ModalidadEntrega = esServicioSucursal(t.service, t.serviceDescription, t.dropOff) ? "sucursal" : "domicilio";
        if (modalidad !== modalidadPedida) continue;
        opciones.push({
          proveedor: "envia",
          courier: t.carrier,
          servicio: t.service,
          descripcion: t.serviceDescription ?? `${t.carrier} ${t.service}`,
          precio: Math.ceil(t.totalPrice),
          plazo: t.deliveryEstimate?.trim() || null,
          modalidad,
        });
      }
    }
    return opciones.sort((a, b) => a.precio - b.precio);
  },

  async crearEnvio({ referencia, destino, paquetes, courier, servicio }): Promise<ResultadoCrearEnvio> {
    let r: RespuestaEnvia<GuiaApi>;
    try {
      r = await llamar<GuiaApi>(
        "/ship/generate/",
        {
          origin: origen(),
          destination: destinoApi(destino),
          packages: paquetesApi(paquetes),
          shipment: { carrier: courier, service: servicio, type: 1, orderReference: referencia },
          settings: { printFormat: "PDF", printSize: "PAPER_4X6", currency: "CLP" },
        },
        30000
      );
    } catch (err) {
      // Timeout: según la doc la guía podría haberse creado y cobrado
      // igual. NO reintentar sin revisar antes en el panel de Envia.
      return {
        ok: false,
        motivo: "error",
        mensaje: `Envia no respondió a tiempo (${err instanceof Error ? err.message : "timeout"}). Revisa en el panel de Envia si la guía se creó antes de reintentar.`,
      };
    }

    if (r.meta === "error" || !r.data?.[0]) {
      const codigo = r.error?.code;
      return {
        ok: false,
        motivo: codigo === ERROR_SIN_SALDO ? "sin_saldo" : "error",
        mensaje: `${codigo ?? ""} ${r.error?.message ?? r.error?.description ?? "Envia no generó la guía."}`.trim(),
      };
    }

    const g = r.data[0];
    return {
      ok: true,
      envio: {
        numeroSeguimiento: g.trackingNumber,
        etiquetaUrl: g.label ?? null,
        trackingUrl: g.trackUrl ?? null,
        costoReal: typeof g.totalPrice === "number" ? Math.ceil(g.totalPrice) : null,
        envioId: g.shipmentId != null ? String(g.shipmentId) : null,
      },
    };
  },

  async seguimiento(numeros) {
    if (numeros.length === 0) return [];
    const r = await llamar<TrackApi>("/ship/generaltrack/", { trackingNumbers: numeros });
    if (r.meta === "error" || !Array.isArray(r.data)) {
      throw new Error(r.error?.message ?? "No se pudo consultar el seguimiento en Envia.");
    }
    return r.data.map(
      (t): EstadoSeguimiento => ({
        numeroSeguimiento: t.trackingNumber,
        estado: normalizarEstado(t.status),
        descripcion: t.eventHistory?.at(-1)?.description ?? t.status ?? "",
        trackingUrl: t.trackUrl ?? null,
      })
    );
  },
};
