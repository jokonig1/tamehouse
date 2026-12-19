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
  // Retiro en sucursal: nombre de la sucursal Chilexpress de destino
  // (la calle/número/comuna son los de la sucursal). null = domicilio.
  empresa?: string | null;
}

export type ModalidadEntrega = "domicilio" | "sucursal";

// Sucursal Chilexpress donde el cliente puede retirar su pedido. Sale
// de la tabla sucursales_chilexpress (ver src/lib/shipping/sucursales.ts);
// codigo es el id (uuid) de la fila.
export interface Sucursal {
  codigo: string;
  nombre: string;
  calle: string;
  numero: string;
  comuna: string;
  direccion: string; // texto completo para mostrar al cliente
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
  courier: string; // código del courier en el proveedor, ej. "chilexpress"
  servicio: string; // código del servicio en el proveedor
  descripcion: string; // texto para mostrar al cliente
  precio: number; // CLP, lo que se le cobra al cliente
  plazo: string | null;
  modalidad: ModalidadEntrega;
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
  // Cotiza hacia una comuna (domicilio) o hacia la dirección de una
  // sucursal (retiro). Las opciones quedan marcadas con la modalidad.
  cotizar(
    destino: Pick<DireccionEnvio, "comuna" | "region"> & Partial<Pick<DireccionEnvio, "calle" | "numero">>,
    paquetes: PaqueteEnvio[],
    modalidad: ModalidadEntrega
  ): Promise<OpcionEnvio[]>;
  crearEnvio(params: {
    referencia: string;
    destino: DireccionEnvio;
    paquetes: PaqueteEnvio[];
    courier: string;
    servicio: string;
  }): Promise<ResultadoCrearEnvio>;
  seguimiento(numeros: string[]): Promise<EstadoSeguimiento[]>;
}
