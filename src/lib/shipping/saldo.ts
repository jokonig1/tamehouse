import "server-only";
import { unstable_cache } from "next/cache";

// Saldo de la cuenta de Envia, para mostrarlo en el dashboard.
// Doc: https://docs.envia.com/reference/company-credit-line.md
// Ojo: si la consulta falla, Envia igual responde HTTP 200, con
// success: false y data: null.

export const ETIQUETA_SALDO_ENVIA = "saldo-envia";

const ES_SANDBOX = (process.env.ENVIA_BASE_URL || "https://api-test.envia.com").includes("-test.");

// Las consultas de cuenta van a otro host que las guías. Si no se
// configura, se usa el del mismo ambiente que ENVIA_BASE_URL (un token
// de producción no sirve en pruebas, ni al revés).
const QUERIES_URL =
  process.env.ENVIA_QUERIES_URL ||
  (ES_SANDBOX ? "https://queries.test.envia.com" : "https://queries.envia.com");

export interface SaldoEnvia {
  saldo: number;
  moneda: string;
  consultadoEn: string;
}

async function consultar(): Promise<SaldoEnvia> {
  const token = process.env.ENVIA_API_TOKEN;
  if (!token) throw new Error("Falta configurar ENVIA_API_TOKEN.");

  const resp = await fetch(`${QUERIES_URL}/company/credit-line`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!resp.ok) throw new Error(`Envia respondió ${resp.status} al consultar el saldo.`);

  const json = (await resp.json()) as {
    success?: boolean;
    data?: { balance?: number | string | null; currency?: string | null } | null;
  };
  const balance = json.data?.balance;
  const saldo = balance === null || balance === undefined || balance === "" ? NaN : Number(balance);
  if (json.success === false || !Number.isFinite(saldo)) {
    throw new Error("Envia no entregó el saldo de la cuenta.");
  }

  const moneda = json.data?.currency ?? "";
  return {
    saldo,
    moneda: /^[A-Z]{3}$/.test(moneda) ? moneda : "CLP",
    consultadoEn: new Date().toISOString(),
  };
}

// Se guarda 10 minutos para no consultar a Envia cada vez que se abre
// el panel. Los errores no quedan guardados: consultar() lanza.
export const obtenerSaldoEnvia = unstable_cache(consultar, ["saldo-envia"], {
  revalidate: 600,
  tags: [ETIQUETA_SALDO_ENVIA],
});
