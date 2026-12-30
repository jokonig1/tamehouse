// Datos legales del vendedor, en un solo lugar. Los usan los términos,
// la política de privacidad y la de devoluciones.
//
// El Reglamento de Comercio Electrónico (Decreto 6 de 2021) pide
// informar quién vende antes de la compra, y la Ley 21.719 pide
// identificar al responsable de los datos personales.
//
// No hay campo de domicilio A PROPÓSITO: Aerstame no tiene dirección
// comercial y su domicilio particular NO se publica en ninguna parte.
// La única dirección pública es la sucursal Chilexpress de devoluciones
// (ver politicas/devoluciones).
export const EMPRESA = {
  razonSocial: "Aerstame SpA",
  nombreFantasia: "Tamehouse",
  rut: "77.711.847-1",
  email: "Ventastamehouse@gmail.com",
};

// "Aerstame SpA, RUT 77.711.847-1".
export function identificacionEmpresa(): string {
  const partes = [EMPRESA.razonSocial];
  if (EMPRESA.rut) partes.push(`RUT ${EMPRESA.rut}`);
  return partes.join(", ");
}
