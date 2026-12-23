// Tarea programada que resuelve pedidos que quedaron "pendiente_pago"
// por mucho tiempo -- típicamente porque el cliente cerró la pestaña
// de Getnet sin volver. Por cada uno, le pide a nuestra propia ruta
// /api/getnet/confirmar que vuelva a consultar el estado real en
// Getnet (nunca se asume fallido sin preguntar primero): si Getnet
// confirma el pago, el pedido queda pagado igual que si el cliente
// hubiera vuelto; si no, queda "fallido" y se libera el stock y el
// cupo del código de descuento.
//
// No importa "@/lib/supabaseAdmin" ni "@/lib/getnet" a propósito --
// tienen `import "server-only"`, que revienta fuera del bundler de
// Next.js. Por eso esta función usa su propio cliente de Supabase y
// delega la consulta a Getnet en la ruta /api/getnet/confirmar.
//
// Requiere en las variables de entorno de Netlify: NEXT_PUBLIC_SUPABASE_URL,
// SUPABASE_SERVICE_ROLE_KEY, GETNET_CRON_SECRET (el mismo valor que
// usa la ruta /api/getnet/confirmar para autenticar esta llamada).
import { createClient } from "@supabase/supabase-js";

const MINUTOS_ANTES_DE_REVISAR = 60;

type PedidoCandidato = { id: string };

const handler = async () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const baseUrl = process.env.URL;
  const cronSecret = process.env.GETNET_CRON_SECRET;

  if (!supabaseUrl || !serviceRoleKey || !baseUrl || !cronSecret) {
    console.error("limpiar-pedidos-pendientes: faltan variables de entorno.");
    return new Response("faltan variables de entorno", { status: 500 });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const limite = new Date(Date.now() - MINUTOS_ANTES_DE_REVISAR * 60 * 1000).toISOString();

  const { data: pedidos, error } = await supabase
    .from("pedidos")
    .select("id")
    .eq("estado", "pendiente_pago")
    .lt("created_at", limite);

  if (error) {
    console.error("limpiar-pedidos-pendientes: no se pudieron leer los pedidos:", error.message);
    return new Response("error leyendo pedidos", { status: 500 });
  }

  let procesados = 0;

  for (const pedido of (pedidos ?? []) as PedidoCandidato[]) {
    try {
      const res = await fetch(`${baseUrl}/api/getnet/confirmar`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-cron-secret": cronSecret },
        body: JSON.stringify({ pedidoId: pedido.id }),
      });

      if (res.ok) {
        procesados++;
      } else {
        console.error(`limpiar-pedidos-pendientes: falló el pedido ${pedido.id}: ${res.status}`);
      }
    } catch (err) {
      console.error(`limpiar-pedidos-pendientes: error con el pedido ${pedido.id}:`, err);
    }
  }

  console.log(`limpiar-pedidos-pendientes: revisados ${pedidos?.length ?? 0}, procesados ${procesados}.`);

  // Borra datos que ya no se necesitan (cotizaciones vencidas, intentos
  // de login y de códigos viejos, auditoría de más de un año). Ver
  // limpiar_datos_vencidos() en schema.sql. Si falla, solo se registra:
  // no afecta la revisión de pedidos de arriba.
  const { data: borrados, error: errorLimpieza } = await supabase.rpc("limpiar_datos_vencidos");
  if (errorLimpieza) {
    console.error("limpiar-pedidos-pendientes: falló la limpieza de datos vencidos:", errorLimpieza.message);
  } else {
    console.log("limpiar-pedidos-pendientes: datos vencidos borrados:", JSON.stringify(borrados));
  }
  return new Response("ok");
};

export default handler;

// Cada 15 minutos. Más seguido que sync-envios porque mientras un
// pedido está pendiente tiene stock (y el cupo de un código de
// descuento, si se usó uno) bloqueados.
export const config = {
  schedule: "*/15 * * * *",
};
