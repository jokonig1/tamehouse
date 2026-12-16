import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PaqueteEnvio } from "./types";

// Arma el paquete a cotizar a partir de lo que hay en el carrito,
// leyendo peso, medidas y precio de cada producto DESDE LA BASE (no
// desde el navegador). Se arma un solo bulto: se suman los pesos y
// las alturas, y se usa el mayor largo y ancho.
//
// Si un producto no tiene medidas cargadas se usan estas por defecto
// (una polera doblada en bolsa); conviene cargarlas en el panel para
// que la cotización sea precisa, porque si el courier detecta más
// peso o volumen, la diferencia la absorbe el negocio.
const POR_DEFECTO = { pesoKg: 0.4, largoCm: 30, anchoCm: 25, altoCm: 4 };

export interface ItemCarrito {
  varianteId: string;
  cantidad: number;
}

interface FilaVariante {
  id: string;
  productos: {
    nombre: string;
    precio: number;
    precio_oferta: number | null;
    oferta_hasta: string | null;
    peso_kg: number | null;
    largo_cm: number | null;
    ancho_cm: number | null;
    alto_cm: number | null;
  } | null;
}

export function validarItems(valor: unknown): ItemCarrito[] | null {
  if (!Array.isArray(valor) || valor.length === 0 || valor.length > 50) return null;
  const items: ItemCarrito[] = [];
  for (const v of valor) {
    if (!v || typeof v !== "object") return null;
    const { varianteId, cantidad } = v as Record<string, unknown>;
    if (typeof varianteId !== "string" || !/^[0-9a-f-]{36}$/i.test(varianteId)) return null;
    if (typeof cantidad !== "number" || !Number.isInteger(cantidad) || cantidad < 1 || cantidad > 20) return null;
    items.push({ varianteId, cantidad });
  }
  return items;
}

export async function armarPaquete(admin: SupabaseClient, items: ItemCarrito[]): Promise<PaqueteEnvio> {
  const { data, error } = await admin
    .from("variantes")
    .select("id, productos(nombre, precio, precio_oferta, oferta_hasta, peso_kg, largo_cm, ancho_cm, alto_cm)")
    .in(
      "id",
      items.map((i) => i.varianteId)
    );

  if (error) throw new Error("No se pudieron leer los productos del carrito.");
  const filas = (data ?? []) as unknown as FilaVariante[];

  let pesoKg = 0;
  let altoCm = 0;
  let largoCm = 0;
  let anchoCm = 0;
  let valorDeclarado = 0;
  const nombres: string[] = [];

  for (const item of items) {
    const p = filas.find((f) => f.id === item.varianteId)?.productos;
    if (!p) throw new Error("Hay un producto del carrito que ya no existe.");

    const ofertaVigente = p.precio_oferta != null && (!p.oferta_hasta || new Date(p.oferta_hasta) > new Date());
    const precio = ofertaVigente ? p.precio_oferta! : p.precio;

    pesoKg += Number(p.peso_kg ?? POR_DEFECTO.pesoKg) * item.cantidad;
    altoCm += Number(p.alto_cm ?? POR_DEFECTO.altoCm) * item.cantidad;
    largoCm = Math.max(largoCm, Number(p.largo_cm ?? POR_DEFECTO.largoCm));
    anchoCm = Math.max(anchoCm, Number(p.ancho_cm ?? POR_DEFECTO.anchoCm));
    valorDeclarado += precio * item.cantidad;
    nombres.push(p.nombre);
  }

  return {
    pesoKg: Math.max(0.1, Math.round(pesoKg * 100) / 100),
    largoCm: Math.ceil(largoCm),
    anchoCm: Math.ceil(anchoCm),
    altoCm: Math.ceil(altoCm),
    valorDeclarado: Math.max(1, valorDeclarado),
    contenido: [...new Set(nombres)].join(", ").slice(0, 100) || "Ropa",
  };
}
