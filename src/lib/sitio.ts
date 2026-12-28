// URL pública del sitio. Netlify define URL con el dominio principal
// (tamehouse.cl).
export const URL_SITIO = (process.env.URL ?? "https://tamehouse.cl").replace(/\/$/, "");
