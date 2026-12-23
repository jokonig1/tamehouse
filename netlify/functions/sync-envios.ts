// Tarea programada (corre sola, sin que nadie entre al panel) que
// revisa en Envia.com el estado real de los envíos Chilexpress y
// actualiza el estado del pedido:
//   - en tránsito (Chilexpress ya recibió el paquete) -> "despachado"
//   - entregado al cliente (o retirado en sucursal)   -> "entregado"
// Los envíos devueltos o con incidencia no cambian solos: se revisan
// a mano en el panel de Envia.
//
// No importa "@/lib/shipping" ni "@/lib/supabaseAdmin" a propósito:
// esos archivos tienen `import "server-only"`, que revienta apenas se
// carga fuera del bundler de Next.js (como acá, que Netlify lo arma
// con su propio bundler). Por eso habla directo con Supabase y con la
// API de seguimiento de Envia (POST /ship/generaltrack/), con la misma
// regla de estados que src/lib/shipping/envia.ts (normalizarEstado).
//
// Requiere en las variables de entorno de Netlify (Site configuration >
// Environment variables, no alcanza con .env.local):
// NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ENVIA_API_TOKEN y
// ENVIA_BASE_URL (si falta, se usa el sandbox).
import { createClient } from "@supabase/supabase-js";
// Ruta relativa a propósito: acá no funcionan los alias "@/..." (ver arriba).
import { enviarCorreoPedidoDespachado } from "../../src/lib/correo/pedido";

type PedidoCandidato = {
  id: string;
  estado: string;
  numero_seguimiento: string;
};

type TrackApi = {
  trackingNumber: string;
  status?: string;
};

// Envia acepta varios números por llamada; se consulta en grupos.
const TAMANO_GRUPO = 20;

function estadoNormalizado(status: string | undefined) {
  const s = (status ?? "").toLowerCase();
  if (!s) return "desconocido";
  if (s.includes("return")) return "devuelto";
  if (s.includes("delivered") && !s.includes("attempt")) return "entregado";
  if (s === "created") return "creado";
  if (s.includes("exception") || s.includes("lost") || s.includes("damage") || s.includes("attempt")) return "incidencia";
  return "en_transito";
}

const handler = async () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const enviaToken = process.env.ENVIA_API_TOKEN;
  const enviaUrl = process.env.ENVIA_BASE_URL || "https://api-test.envia.com";

  if (!supabaseUrl || !serviceRoleKey || !enviaToken) {
    console.error("sync-envios: faltan variables de entorno.");
    return new Response("faltan variables de entorno", { status: 500 });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data, error } = await supabase
    .from("pedidos")
    .select("id, estado, numero_seguimiento")
    .eq("proveedor_envio", "envia")
    .not("numero_seguimiento", "is", null)
    .in("estado", ["pagado", "preparando", "despachado"]);

  if (error) {
    console.error("sync-envios: no se pudieron leer los pedidos:", error.message);
    return new Response("error leyendo pedidos", { status: 500 });
  }

  const pedidos = (data ?? []) as PedidoCandidato[];
  let actualizados = 0;

  for (let i = 0; i < pedidos.length; i += TAMANO_GRUPO) {
    const grupo = pedidos.slice(i, i + TAMANO_GRUPO);
    let estados: TrackApi[] = [];

    try {
      const res = await fetch(`${enviaUrl}/ship/generaltrack/`, {
        method: "POST",
        headers: { Authorization: `Bearer ${enviaToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ trackingNumbers: grupo.map((p) => p.numero_seguimiento) }),
        signal: AbortSignal.timeout(20000),
      });
      const cuerpo = (await res.json().catch(() => null)) as { meta?: string; data?: TrackApi[] } | null;
      // Error puntual de Envia: no es grave, se reintenta en el próximo ciclo.
      if (!cuerpo || cuerpo.meta === "error" || !Array.isArray(cuerpo.data)) continue;
      estados = cuerpo.data;
    } catch (err) {
      console.error("sync-envios: error consultando Envia:", err);
      continue;
    }

    for (const pedido of grupo) {
      const t = estados.find((e) => e.trackingNumber === pedido.numero_seguimiento);
      if (!t) continue;
      const estadoEnvio = estadoNormalizado(t.status);

      let nuevoEstado: string | null = null;
      if (estadoEnvio === "entregado" && pedido.estado !== "entregado") {
        nuevoEstado = "entregado";
      } else if (estadoEnvio === "en_transito" && (pedido.estado === "pagado" || pedido.estado === "preparando")) {
        nuevoEstado = "despachado";
      }
      if (!nuevoEstado) continue;

      const { error: errorUpdate } = await supabase
        .from("pedidos")
        .update({ estado: nuevoEstado })
        .eq("id", pedido.id);

      if (errorUpdate) {
        console.error(`sync-envios: no se pudo actualizar ${pedido.id}:`, errorUpdate.message);
      } else {
        actualizados++;
        // Solo al pasar a "despachado": el estado anterior era pagado o
        // preparando, así que esto ocurre una sola vez por pedido.
        if (nuevoEstado === "despachado") {
          await enviarCorreoPedidoDespachado(supabase, pedido.id);
        }
      }
    }
  }

  console.log(`sync-envios: revisados ${pedidos.length}, actualizados ${actualizados}.`);
  return new Response("ok");
};

export default handler;

// Cada 30 minutos. Sintaxis cron estándar: minuto hora día mes día-semana.
export const config = {
  schedule: "*/30 * * * *",
};
