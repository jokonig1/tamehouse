// Registro de errores del servidor sin datos personales (ISO 27001
// A.8.15 / ISO 27701). Los logs de Netlify los ve cualquiera con acceso
// al sitio y se guardan fuera de nuestro control, así que no deben
// llevar correos, teléfonos, RUT ni direcciones. Un error de Envia o
// Getnet puede repetir lo que se le mandó, por eso se limpia el texto.
function limpiar(texto: string): string {
  return texto
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[correo]")
    .replace(/\b\d{1,2}\.?\d{3}\.?\d{3}-[\dkK]\b/g, "[rut]")
    .replace(/\+?\d[\d\s-]{7,}\d/g, "[número]")
    .slice(0, 300);
}

export function registrarError(contexto: string, err: unknown): void {
  const mensaje = err instanceof Error ? err.message : typeof err === "string" ? err : "error sin mensaje";
  console.error(`${contexto}: ${limpiar(mensaje)}`);
}
