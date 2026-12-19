// Consulta SOLO DE LECTURA de precios de Chilexpress en Envia.com, para
// revisar la cuenta real antes de abrir la tienda. No genera guías ni
// cobra nada: solo pide cotizaciones (cotizar es gratis).
//
// Se ejecuta en el computador, desde la raíz del proyecto (Node 20.6+):
//
//   node --env-file=.env.local scripts/consultar-chilexpress-envia.mjs "<comuna>" <REGION> ["<calle>" "<número>"]
//   ej: node --env-file=.env.local scripts/consultar-chilexpress-envia.mjs "Providencia" RM
//   ej: node --env-file=.env.local scripts/consultar-chilexpress-envia.mjs "Providencia" RM "Av. Providencia" "1234"
//
// Con calle y número cotiza hacia esa dirección (por ejemplo, la de una
// sucursal de la tabla sucursales_chilexpress, para ver lo que pagaría
// un cliente que retira ahí).
//
// Usa ENVIA_API_TOKEN, ENVIA_BASE_URL y ENVIO_ORIGEN_* de .env.local.
// Ojo: en el sandbox Chilexpress cotiza todo a $60 (precio falso); para
// ver precios reales hay que usar el token y la URL de PRODUCCIÓN
// (https://api.envia.com).

const SHIP_URL = process.env.ENVIA_BASE_URL || "https://api-test.envia.com";
const ES_SANDBOX = SHIP_URL.includes("-test.");
const CARRIER = "chilexpress";

const token = process.env.ENVIA_API_TOKEN;
if (!token) {
  console.error("Falta ENVIA_API_TOKEN en .env.local.");
  process.exit(1);
}

const [comuna, region, calle, numero] = process.argv.slice(2);
if (!comuna || !region) {
  console.error('Uso: node --env-file=.env.local scripts/consultar-chilexpress-envia.mjs "<comuna>" <REGION> ["<calle>" "<número>"]');
  process.exit(1);
}

function direccion(nombre, calleDir, numeroDir, comunaDir, regionDir) {
  return {
    name: nombre,
    phone: "912345678",
    email: "consulta@example.com",
    street: calleDir || "Calle Destino",
    number: numeroDir || "100",
    city: comunaDir,
    state: regionDir,
    country: "CL",
    postalCode: "000",
  };
}

const PAQUETE = {
  type: "box",
  content: "Polera",
  amount: 1,
  declaredValue: 20000,
  weight: 0.4,
  weightUnit: "KG",
  lengthUnit: "CM",
  dimensions: { length: 30, width: 25, height: 4 },
};

async function main() {
  console.log(`Ambiente: ${ES_SANDBOX ? "SANDBOX (precios falsos)" : "PRODUCCIÓN"} — ${SHIP_URL}`);

  const origen = direccion(
    process.env.ENVIO_ORIGEN_NOMBRE || "Tame House",
    process.env.ENVIO_ORIGEN_CALLE,
    process.env.ENVIO_ORIGEN_NUMERO,
    process.env.ENVIO_ORIGEN_COMUNA || "Santiago",
    process.env.ENVIO_ORIGEN_REGION || "RM"
  );
  const destino = direccion("Cliente", calle, numero, comuna, region);

  let res;
  try {
    res = await fetch(`${SHIP_URL}/ship/rate/`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        origin: origen,
        destination: destino,
        packages: [PAQUETE],
        shipment: { carrier: CARRIER, type: 1 },
        settings: { currency: "CLP" },
      }),
      signal: AbortSignal.timeout(30000),
    });
  } catch (err) {
    console.error("Envia no respondió:", err?.message ?? err);
    process.exit(1);
  }

  const texto = await res.text();
  let json = null;
  try {
    json = JSON.parse(texto);
  } catch {
    // Algunos errores (ej. 401) vienen en texto plano.
  }

  console.log(`\n=== Chilexpress hacia ${destino.street} ${destino.number}, ${comuna} (${region}) — polera 0,4 kg ===`);
  if (json?.meta === "error" || !Array.isArray(json?.data)) {
    const e = json?.error;
    console.log(`ERROR ${e?.code ?? res.status}: ${e?.message ?? e?.description ?? texto.slice(0, 200)}`);
    return;
  }
  for (const o of json.data) {
    console.log(`servicio=${String(o.service).padEnd(16)} $${o.totalPrice} ${o.currency}  "${o.serviceDescription ?? ""}"  ${o.deliveryEstimate ?? ""}`);
  }
  console.log("\nNo se generó ninguna guía ni se cobró nada.");
}

main().catch((err) => {
  console.error("Error inesperado:", err);
  process.exit(1);
});
