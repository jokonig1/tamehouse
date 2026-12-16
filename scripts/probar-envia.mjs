// Prueba la API de Envia.com contra el SANDBOX (api-test.envia.com):
// lista los couriers de Chile, cotiza desde Pudahuel a varias comunas y,
// solo si se pide, genera UNA guía de prueba.
//
// Se ejecuta en el computador, desde la raíz del proyecto (Node 20.6+):
//
//   node --env-file=.env.local scripts/probar-envia.mjs
//     Lista couriers y cotiza. No genera guías.
//
//   node --env-file=.env.local scripts/probar-envia.mjs --generar dhl
//     Además genera una guía de prueba con ese courier hacia la primera
//     comuna. Según la doc, en el sandbox de Chile solo DHL hace el ciclo
//     completo (https://docs.envia.com/docs/shipping-to-chile.md).
//
// Lee ENVIA_API_TOKEN de .env.local (token del panel SANDBOX, nunca el de
// producción). El script se niega a correr contra URLs que no sean de
// pruebas. Las direcciones son ficticias, solo para el sandbox.
//
// Fuentes de los formatos usados:
//   https://docs.envia.com/reference/shipping-rates.md
//   https://docs.envia.com/reference/create-shipping-label.md
//   https://docs.envia.com/docs/shipping-to-chile.md
//   https://docs.envia.com/docs/errors-shipping-api.md

const SHIP_URL = "https://api-test.envia.com";
const QUERIES_URL = "https://queries.test.envia.com";
const STATES_URL = "https://queries.envia.com/state?country_code=CL"; // catálogo público, sin token

const token = process.env.ENVIA_API_TOKEN;
if (!token) {
  console.error("Falta ENVIA_API_TOKEN en .env.local (token del panel sandbox de Envia).");
  process.exit(1);
}

const args = process.argv.slice(2);
const iGenerar = args.indexOf("--generar");
const courierGenerar = iGenerar >= 0 ? args[iGenerar + 1] : null;

const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

const normalizar = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

async function pedir(url, opciones = {}) {
  let res;
  try {
    res = await fetch(url, {
      ...opciones,
      headers: { ...headers, ...opciones.headers },
      signal: AbortSignal.timeout(30000),
    });
  } catch (err) {
    return { status: "timeout", json: null, texto: String(err?.message ?? err) };
  }
  const texto = await res.text();
  let json = null;
  try {
    json = JSON.parse(texto);
  } catch {
    // La API responde texto plano en algunos errores (por ejemplo 401).
  }
  return { status: res.status, json, texto };
}

// --- 1. Catálogo de regiones de Chile (códigos de 2 letras) ---
async function cargarRegiones() {
  const { status, json, texto } = await pedir(STATES_URL, { headers: { Authorization: "" } });
  const lista = Array.isArray(json) ? json : json?.data;
  if (!Array.isArray(lista)) {
    console.error(`No se pudo leer el catálogo de regiones (HTTP ${status}):`, texto.slice(0, 300));
    process.exit(1);
  }
  console.log(`Regiones CL: ${lista.length}. Ejemplo crudo:`, JSON.stringify(lista[0]));
  return lista;
}

// El formato exacto de cada región no está en la doc que leímos: se
// prueban los nombres de campo más probables y, si no calza, se muestra
// el objeto crudo para corregirlo.
function codigoRegion(regiones, nombreBuscado) {
  const r = regiones.find((x) =>
    [x.name, x.state_name, x.description].some((n) => normalizar(n).includes(normalizar(nombreBuscado)))
  );
  const codigo = r?.code_2_digits ?? r?.code ?? r?.state_code ?? r?.abbreviation;
  if (!codigo) {
    console.error(`No encontré el código de la región "${nombreBuscado}".`);
    process.exit(1);
  }
  return codigo;
}

// --- 2. Couriers disponibles en Chile (nacional, paquetería) ---
async function listarCouriers() {
  const { status, json, texto } = await pedir(`${QUERIES_URL}/available-carrier/CL/0/1`);
  const lista = Array.isArray(json) ? json : json?.data;
  if (!Array.isArray(lista)) {
    console.error(`No se pudo listar couriers (HTTP ${status}):`, texto.slice(0, 300));
    return [];
  }
  const nombres = lista.map((c) => c.name ?? c.carrier ?? JSON.stringify(c));
  console.log("Couriers CL en sandbox:", nombres.join(", "));
  return nombres;
}

function direccion(nombre, calle, numero, comuna, region) {
  return {
    name: nombre,
    phone: "912345678",
    email: "pruebas@example.com",
    street: calle,
    number: numero,
    city: comuna,
    state: region,
    country: "CL",
    postalCode: "000", // Chile no usa código postal, pero la API lo exige.
  };
}

const PAQUETE = {
  type: "box",
  content: "Polera",
  amount: 1,
  declaredValue: 15000,
  weight: 1,
  weightUnit: "KG",
  lengthUnit: "CM",
  dimensions: { length: 25, width: 25, height: 5 },
};

async function main() {
  const regiones = await cargarRegiones();
  const couriers = await listarCouriers();

  const origen = direccion("Tame House (prueba)", "Calle Prueba", "100", "Pudahuel", codigoRegion(regiones, "metropolitana"));
  const destinos = [
    ["Valparaíso", "valparaiso"],
    ["Concepción", "bio-bio"],
    ["Puerto Montt", "los lagos"],
    ["Punta Arenas", "magallanes"],
    ["Las Condes", "metropolitana"],
  ].map(([comuna, region]) => direccion("Cliente Prueba", "Calle Destino", "200", comuna, codigoRegion(regiones, region)));

  // Con --generar se salta la tabla completa de cotizaciones (es lenta).
  if (!courierGenerar) console.log("\n=== Cotizaciones (1 kg, 25x25x5 cm) ===");
  for (const destino of courierGenerar ? [] : destinos) {
    for (const carrier of couriers) {
      const { status, json, texto } = await pedir(`${SHIP_URL}/ship/rate/`, {
        method: "POST",
        body: JSON.stringify({
          origin: origen,
          destination: destino,
          packages: [PAQUETE],
          shipment: { carrier, type: 1 },
          settings: { currency: "CLP" },
        }),
      });
      // Ojo: la API devuelve casi todos los errores con HTTP 200 y meta "error".
      if (json?.meta === "error" || !Array.isArray(json?.data)) {
        const e = json?.error;
        console.log(`${destino.city.padEnd(13)} ${carrier.padEnd(14)} ERROR ${e?.code ?? status}: ${e?.message ?? e?.description ?? texto.slice(0, 120)}`);
        continue;
      }
      for (const o of json.data) {
        console.log(
          `${destino.city.padEnd(13)} ${String(o.carrier).padEnd(14)} ${String(o.service).padEnd(18)} $${o.totalPrice} ${o.currency}  ${o.deliveryEstimate ?? ""}  ${o.dropOff != null ? `dropOff=${o.dropOff}` : ""}`
        );
      }
    }
  }

  if (!courierGenerar) {
    console.log("\nNo se generó ninguna guía (usa --generar <courier> para probarlo).");
    return;
  }

  // Para generar hay que indicar el servicio: se toma el primero que cotice.
  const destino = destinos[0];
  const cot = await pedir(`${SHIP_URL}/ship/rate/`, {
    method: "POST",
    body: JSON.stringify({
      origin: origen,
      destination: destino,
      packages: [PAQUETE],
      shipment: { carrier: courierGenerar, type: 1 },
      settings: { currency: "CLP" },
    }),
  });
  const servicio = cot.json?.data?.[0]?.service;
  if (!servicio) {
    console.error(`\n${courierGenerar} no cotizó hacia ${destino.city}; no se puede generar.`, cot.texto.slice(0, 300));
    return;
  }

  console.log(`\n=== Generando guía de prueba: ${courierGenerar} / ${servicio} → ${destino.city} ===`);
  const gen = await pedir(`${SHIP_URL}/ship/generate/`, {
    method: "POST",
    body: JSON.stringify({
      origin: origen,
      destination: destino,
      packages: [PAQUETE],
      shipment: { carrier: courierGenerar, service: servicio, type: 1, orderReference: "PRUEBA-TAMEHOUSE" },
      settings: { printFormat: "PDF", printSize: "PAPER_4X6", currency: "CLP" },
    }),
  });
  if (gen.json?.meta === "error" || !Array.isArray(gen.json?.data)) {
    const e = gen.json?.error;
    console.error(`ERROR ${e?.code ?? gen.status}: ${e?.message ?? e?.description ?? gen.texto.slice(0, 300)}`);
    if (e?.code === 1110) console.error("→ 1110 = sin saldo para cobrar la guía (no reintentar automáticamente).");
    return;
  }
  console.log(JSON.stringify(gen.json.data, null, 2));
}

main().catch((err) => {
  console.error("Error inesperado:", err);
  process.exit(1);
});
