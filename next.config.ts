import type { NextConfig } from "next";

const esDesarrollo = process.env.NODE_ENV !== "production";

// Content-Security-Policy: lista de orígenes desde los que el navegador
// puede cargar cada tipo de recurso. Si alguien lograra inyectar código
// en una página, el navegador no lo dejaría cargar scripts ni mandar
// datos a otros dominios. Si se agrega un servicio externo nuevo (un
// video de otra plataforma, analítica, etc.), hay que sumarlo aquí.
//  - script/style 'unsafe-inline': Next.js inserta scripts y estilos en
//    línea para arrancar la página.
//  - 'unsafe-eval' y ws: solo en desarrollo (recarga en caliente).
//  - img: Supabase Storage (fotos) y picsum (imágenes de prueba).
//  - connect: Supabase (base de datos y sesión) y Nominatim de
//    OpenStreetMap (buscar la dirección en el checkout).
//  - frame: videos de YouTube y Spotify (sección música) y el mapa de
//    OpenStreetMap (confirmar la dirección en el checkout).
//  - Getnet no se lista: el cliente navega a su página, no se carga
//    dentro de la tienda.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${esDesarrollo ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co https://picsum.photos",
  "font-src 'self' data:",
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co https://nominatim.openstreetmap.org${esDesarrollo ? " ws://localhost:* ws://127.0.0.1:*" : ""}`,
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com https://open.spotify.com https://www.openstreetmap.org",
  "media-src 'self'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  ...(esDesarrollo ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const nextConfig: NextConfig = {
  // Encabezados de seguridad para todas las páginas (ISO 27001 A.8.23 /
  // A.8.26). HSTS y nosniff también los pone Netlify; se repiten aquí
  // para no depender del hosting. X-Frame-Options impide que otro sitio muestre la
  // tienda dentro de un marco (clickjacking); Referrer-Policy evita
  // mandar la URL completa a otros sitios; Permissions-Policy apaga
  // cámara, micrófono y ubicación, que la tienda no usa.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value:
              "camera=(), microphone=(), geolocation=(), payment=(), usb=(), bluetooth=(), serial=()",
          },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Content-Security-Policy", value: csp },
        ],
      },
    ];
  },
  images: {
    // Las imágenes ya llegan livianas: las de Supabase se comprimen al
    // subirlas (WebP, tamaño real de uso) y las de /public están
    // optimizadas a mano. Sin optimización, el navegador las pide directo
    // a Supabase y no pasan por Netlify, así no gastan créditos del plan
    // gratis (tráfico) en servirlas.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      {
        protocol: "https",
        hostname: "picsum.photos",
      },
    ],
  },
};

export default nextConfig;
