// Envío de correos transaccionales. Hoy con Brevo
// (https://developers.brevo.com/reference/sendtransacemail); para
// cambiar de servicio basta con reemplazar enviarCorreo().
//
// Este archivo no importa "server-only" ni usa alias "@/..." a
// propósito: lo importan también las funciones programadas de Netlify
// (netlify/functions), que se arman fuera del bundler de Next.js.
//
// Variables de entorno (ver .env.example):
//   BREVO_API_KEY            clave de la API de Brevo (secreta)
//   CORREO_REMITENTE         correo desde el que salen (verificado en Brevo)
//   CORREO_REMITENTE_NOMBRE  nombre que ve el cliente (por defecto "Tamehouse")
//   CORREO_AVISOS_PEDIDOS    correos del equipo para avisos, separados por coma
//   CORREO_RESPONDER_A       correo que recibe las respuestas de los clientes (opcional)

export interface Destinatario {
  email: string;
  nombre?: string | null;
}

export interface Correo {
  para: Destinatario[];
  asunto: string;
  html: string;
  texto: string;
}

// Devuelve true si el correo salió. Nunca lanza: un correo que falla no
// debe romper la confirmación de un pago ni el seguimiento de envíos;
// el error queda en el log.
export async function enviarCorreo(correo: Correo): Promise<boolean> {
  const apiKey = process.env.BREVO_API_KEY;
  const remitente = process.env.CORREO_REMITENTE;
  const responderA = process.env.CORREO_RESPONDER_A?.trim();
  const para = correo.para.filter((d) => d.email && d.email.includes("@"));

  if (!apiKey || !remitente) {
    console.warn("correo: falta BREVO_API_KEY o CORREO_REMITENTE; no se envió:", correo.asunto);
    return false;
  }
  if (para.length === 0) return false;

  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": apiKey, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        sender: { email: remitente, name: process.env.CORREO_REMITENTE_NOMBRE || "Tamehouse" },
        // Si el cliente responde, la respuesta llega a este correo y no al remitente (que no tiene bandeja).
        ...(responderA ? { replyTo: { email: responderA } } : {}),
        to: para.map((d) => (d.nombre ? { email: d.email, name: d.nombre } : { email: d.email })),
        subject: correo.asunto,
        htmlContent: correo.html,
        textContent: correo.texto,
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      // Solo el código y el mensaje de Brevo: nada del contenido del correo.
      const cuerpo = (await res.json().catch(() => null)) as { code?: string; message?: string } | null;
      console.error(`correo: Brevo respondió ${res.status} (${cuerpo?.code ?? ""} ${cuerpo?.message ?? ""})`);
      return false;
    }
    return true;
  } catch (err) {
    console.error("correo: no se pudo conectar con Brevo:", err instanceof Error ? err.message : err);
    return false;
  }
}

// Correos del equipo que reciben los avisos de pedidos nuevos.
export function correosDelEquipo(): Destinatario[] {
  return (process.env.CORREO_AVISOS_PEDIDOS ?? "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean)
    .map((email) => ({ email }));
}
