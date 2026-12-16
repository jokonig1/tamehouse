// Tipos comunes de la capa de envíos. El checkout y el panel admin
// dependen SOLO de estos tipos y de getProveedorEnvio() (index.ts),
// nunca de un courier o plataforma concreta (Envia, manual, etc.).

export type CodigoRegion = string; // Código de 2 letras (RM, VS, BI...), catálogo de Envia.

export interface DireccionEnvio {
  nombre: string;
  telefono: string;
  email: string;
  calle: string;
  numero: string;
  depto?: string | null;
  comuna: string;
  region: CodigoRegion;
  rut?: string | null;
}

export interface PaqueteEnvio {
  pesoKg: number;
  largoCm: number;
  anchoCm: number;
  altoCm: number;
  valorDeclarado: number;
  contenido: string;
}

export interface OpcionEnvio {
  proveedor: string; // "envia" | "manual"
  courier: string; // "starken", "chilexpress"... o "manual"
  servicio: string; // código del servicio en el proveedor
  descripcion: string; // texto para mostrar al cliente
  precio: number; // CLP, lo que se le cobra al cliente
  plazo: string | null;
}

export interface EnvioCreado {
  numeroSeguimiento: string;
  etiquetaUrl: string | null;
  trackingUrl: string | null;
  costoReal: number | null;
  envioId: string | null;
}

// Resultado de crear una guía. "sin_saldo" no es un error del pedido:
// el pedido sigue pagado y la guía se reintenta a mano tras recargar.
export type ResultadoCrearEnvio =
  | { ok: true; envio: EnvioCreado }
  | { ok: false; motivo: "sin_saldo" | "error"; mensaje: string };

export type EstadoEnvioNormalizado = "creado" | "en_transito" | "entregado" | "devuelto" | "incidencia" | "desconocido";

export interface EstadoSeguimiento {
  numeroSeguimiento: string;
  estado: EstadoEnvioNormalizado;
  descripcion: string;
  trackingUrl: string | null;
}

export interface ProveedorEnvio {
  readonly nombre: string;
  cotizar(destino: Pick<DireccionEnvio, "comuna" | "region">, paquetes: PaqueteEnvio[]): Promise<OpcionEnvio[]>;
  crearEnvio(params: {
    referencia: string;
    destino: DireccionEnvio;
    paquetes: PaqueteEnvio[];
    courier: string;
    servicio: string;
  }): Promise<ResultadoCrearEnvio>;
  seguimiento(numeros: string[]): Promise<EstadoSeguimiento[]>;
}
