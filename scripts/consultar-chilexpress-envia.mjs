// Consulta SOLO DE LECTURA de Chilexpress en Envia.com, para dejar
// configurada la tienda con la cuenta real. No genera guías ni cobra
// nada: solo lista sucursales y pide cotizaciones (cotizar es gratis).
//
// Se ejecuta en el computador, desde la raíz del proyecto (Node 20.6+):
//
//   node --env-file=.env.local scripts/consultar-chilexpress-envia.mjs "<comuna>" <REGION>
//   ej: node --env-file=.env.local scripts/consultar-chilexpress-envia.mjs "Providencia" RM
//
// Usa ENVIA_API_TOKEN y ENVIA_BASE_URL de .env.local. Ojo: en el sandbox
// Chilexpress NO cotiza (lo dice la doc de Envia para Chile), así que
// para ver precios y servicios reales hay que usar el token y la URL de
// PRODUCCIÓN (https://api.envia.com).
//
// Muestra:
//   1. Sucursales Chilexpress de esa comuna, con su código. El código
//      de la sucursal donde Aerstame deja los paquetes va en
//      ENVIO_ORIGEN_BRANCH_CODE (y su dirección en ENVIO_ORIGEN_CALLE,
//      _NUMERO, _COMUNA, _REGION).
//   2. Servicios que cotiza Chilexpress a domicilio y a una sucursal de
//      esa comuna. Los códigos de los servicios "a sucursal" van en
//      ENVIA_SERVICIOS_SUCURSAL si la tienda no los reconoce sola.

const SHIP_URL = process.env.ENVIA_BASE_URL || "https://api-test.envia.com";
const ES_SANDBOX = SHIP_URL.includes("-test.");
const QUERIES_URL =
  process.env.ENVIA_QUERIES_URL || (ES_SANDBOX ? "https://queries.test.envia.com" : "https://queries.envia.com");
const CARRIER = "chilexpress";

const token = process.env.ENVIA_API_TOKEN;
if (!token) {
  console.error("Falta ENVIA_API_TOKEN en .env.local.");
  process.exit(1);
}

const [comuna, region] = process.argv.slice(2);
if (!comuna || !region) {
  console.error('Uso: node --env-file=.env.local scripts/consultar-chilexpress-envia.mjs "<comuna>" <REGION>');
  process.exit(1);
}

const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

async function pedir(url, opciones = {}) {
  try {
    const res = await fetch(url, { ...opciones, headers, signal: AbortSignal.timeout(30000) });
    const texto = await res.text();
    let json = null;
    try {
      json = JSON.parse(texto);
    } catch {
      // Algunos errores (ej. 401) vienen en texto plano.
    }
    return { status: res.status, json, texto };
  } catch (err) {
    return { status: "timeout", json: null, texto: String(err?.message ?? err) };
  }
}

function direccion(nombre, calle, numero, comunaDir, regionDir, extra = {}) {
  return {
    name: nombre,
    phone: "912345678",
    email: "consulta@example.com",
    street: calle || "Sin calle",
    number: numero || "0",
    city: comunaDir,
    state: regionDir,
    country: "CL",
    postalCode: "000",
    ...extra,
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

function imprimirCotizacion(titulo, r) {
  console.log(`\n=== ${titulo} ===`);
  if (r.json?.meta === "error" || !Array.isArray(r.json?.data)) {
    const e = r.json?.error;
    console.log(`ERROR ${e?.code ?? r.status}: ${e?.message ?? e?.description ?? r.texto.slice(0, 200)}`);
    return;
  }
  for (const o of r.json.data) {
    console.log(
      `servicio=${String(o.service).padEnd(22)} $${o.totalPrice} ${o.currency}  "${o.serviceDescription ?? ""}"  ${o.deliveryEstimate ?? ""}${o.dropOff != null ? `  dropOff=${o.dropOff}` : ""}`
    );
  }
}

async function main() {
  console.log(`Ambiente: ${ES_SANDBOX ? "SANDBOX (Chilexpress no cotiza aquí)" : "PRODUCCIÓN"} — ${SHIP_URL}`);

  // 1. Sucursales (type=3: donde se dejan y donde se retiran paquetes).
  const params = new URLSearchParams({ state: region, locality: comuna, type: "3" });
  const suc = await pedir(`${QUERIES_URL}/branches/${CARRIER}/CL?${params}`);
  const lista = Array.isArray(suc.json) ? suc.json : Array.isArray(suc.json?.data) ? suc.json.data : null;
  console.log(`\n=== Sucursales Chilexpress en ${comuna} (${region}) ===`);
  if (!lista) {
    console.log(`No se pudieron listar (HTTP ${suc.status}): ${suc.texto.slice(0, 200)}`);
  } else if (lista.length === 0) {
    console.log("Envia no devolvió sucursales para esa comuna.");
  } else {
    for (const b of lista) {
      const a = b.address ?? {};
      console.log(
        `codigo=${String(b.branch_code ?? b.branch_id).padEnd(10)} ${b.reference ?? ""} — ${a.street ?? ""} ${a.number ?? ""}, ${a.city ?? a.locality ?? ""}  [recibe envíos (drop-off): ${a.admission ? "sí" : "no"} · entrega a clientes: ${a.delivery ? "sí" : "no"}]`
      );
    }
  }

  // 2. Cotizaciones. Origen: el de .env.local si está; si no, uno de prueba.
  const origen = direccion(
    process.env.ENVIO_ORIGEN_NOMBRE || "Tame House",
    process.env.ENVIO_ORIGEN_CALLE,
    process.env.ENVIO_ORIGEN_NUMERO,
    process.env.ENVIO_ORIGEN_COMUNA || "Santiago",
    process.env.ENVIO_ORIGEN_REGION || "RM",
    process.env.ENVIO_ORIGEN_BRANCH_CODE ? { branchCode: process.env.ENVIO_ORIGEN_BRANCH_CODE } : {}
  );

  const cuerpo = (destino) =>
    JSON.stringify({
      origin: origen,
      destination: destino,
      packages: [PAQUETE],
      shipment: { carrier: CARRIER, type: 1 },
      settings: { currency: "CLP" },
    });

  const domicilio = direccion("Cliente", "Calle Destino", "200", comuna, region);
  imprimirCotizacion(
    `Cotización a DOMICILIO en ${comuna}`,
    await pedir(`${SHIP_URL}/ship/rate/`, { method: "POST", body: cuerpo(domicilio) })
  );

  const sucursalDestino = lista?.find((b) => b.address?.delivery !== false);
  if (sucursalDestino) {
    const a = sucursalDestino.address ?? {};
    const destino = direccion("Cliente", a.street, a.number, comuna, region, {
      branchCode: sucursalDestino.branch_code ?? String(sucursalDestino.branch_id),
    });
    imprimirCotizacion(
      `Cotización a SUCURSAL ${sucursalDestino.reference ?? sucursalDestino.branch_code}`,
      await pedir(`${SHIP_URL}/ship/rate/`, { method: "POST", body: cuerpo(destino) })
    );
  }

  console.log("\nNo se generó ninguna guía ni se cobró nada.");
}

main().catch((err) => {
  console.error("Error inesperado:", err);
  process.exit(1);
});
