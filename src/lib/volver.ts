// Páginas a las que se puede volver después de iniciar sesión o crear la
// cuenta (?volver=/checkout). Es una lista cerrada a propósito: si se
// aceptara cualquier dirección, un link falso podría mandar al cliente a
// otro sitio justo después de ingresar su contraseña.
const PAGINAS_PERMITIDAS = ["/checkout", "/carrito"];

export function paginaParaVolver(valor: string | null): string | null {
  return valor !== null && PAGINAS_PERMITIDAS.includes(valor) ? valor : null;
}

// Agrega ?volver= a un link de login o registro, si corresponde.
export function conVolver(href: string, volver: string | null): string {
  const pagina = paginaParaVolver(volver);
  return pagina ? `${href}?volver=${encodeURIComponent(pagina)}` : href;
}

// true si se llegó desde el link de confirmación del correo. Si además no
// hay sesión (se abrió en otro navegador), la cuenta ya quedó confirmada y
// solo falta ingresar.
export function vieneDeConfirmarCorreo(): boolean {
  return new URLSearchParams(window.location.search).has("code");
}

// true si se llegó desde un link de correo que Supabase rechazó (vencido,
// ya usado o abierto en otro navegador): viene ?error=...&error_code=...
export function linkDeCorreoInvalido(): boolean {
  const params = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  return params.has("error_code") || hash.has("error_code");
}

// Para usar al enviar un formulario (solo en el navegador).
export function volverDeLaUrl(): string | null {
  return paginaParaVolver(new URLSearchParams(window.location.search).get("volver"));
}
