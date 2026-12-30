// Datos legales del vendedor, en un solo lugar. Los usan los términos,
// la política de privacidad y la de devoluciones.
//
// El Reglamento de Comercio Electrónico (Decreto 6 de 2021) pide
// informar quién vende antes de la compra, y la Ley 21.719 pide
// identificar al responsable de los datos personales.
//
// domicilio queda vacío A PROPÓSITO: Aerstame no tiene dirección
// comercial y su domicilio particular NO se publica en ninguna parte.
// Con el campo vacío, las páginas no lo muestran. La única dirección
// pública es la sucursal Chilexpress de devoluciones (ver
// politicas/devoluciones).
export const EMPRESA = {
  razonSocial: "Aerstame SpA",
  nombreFantasia: "Tamehouse",
  rut: "77.711.847-1",
  domicilio: "",
  email: "Ventastamehouse@gmail.com",
};

// "Aerstame SpA, RUT 76.xxx.xxx-x, con domicilio en ..." con solo los
// datos que estén completos.
export function identificacionEmpresa(): string {
  const partes = [EMPRESA.razonSocial];
  if (EMPRESA.rut) partes.push(`RUT ${EMPRESA.rut}`);
  if (EMPRESA.domicilio) partes.push(`con domicilio en ${EMPRESA.domicilio}`);
  return partes.join(", ");
}
