import "server-only";
import { proveedorEnvia } from "./envia";
import type { ProveedorEnvio } from "./types";

export type * from "./types";

// Proveedor activo, elegido por variable de entorno para poder cambiar
// de plataforma sin tocar el checkout ni el panel. Por ahora solo
// existe "envia"; el proveedor "manual" (tarifa fija por región, guía
// hecha a mano) se agrega cuando el equipo defina las tarifas.
export function getProveedorEnvio(): ProveedorEnvio {
  const nombre = process.env.SHIPPING_PROVIDER ?? "envia";
  switch (nombre) {
    case "envia":
      return proveedorEnvia;
    default:
      throw new Error(`Proveedor de envíos desconocido: ${nombre}.`);
  }
}
