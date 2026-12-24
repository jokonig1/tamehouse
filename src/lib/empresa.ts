// Datos legales del vendedor, en un solo lugar. Los usan los términos,
// la política de privacidad, la de devoluciones y el footer.
//
// El Reglamento de Comercio Electrónico (Decreto 6 de 2021) pide
// informar quién vende antes de la compra, y la Ley 21.719 pide
// identificar al responsable de los datos personales.
//
// PENDIENTE: el domicilio. Es la casa del dueño y no se quiere publicar;
// falta definir una dirección comercial (por ejemplo, una oficina
// virtual). Mientras esté vacío, las páginas no lo muestran.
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
