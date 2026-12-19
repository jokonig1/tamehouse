// URL pública del sitio. Netlify define URL con el dominio principal
// (hoy tamehouse.netlify.app; cambia solo al conectar el dominio).
export const URL_SITIO = (process.env.URL ?? "https://tamehouse.netlify.app").replace(/\/$/, "");
