import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Encabezados de seguridad para todas las páginas. HSTS y nosniff ya
  // los pone Netlify. X-Frame-Options impide que otro sitio muestre la
  // tienda dentro de un marco (clickjacking); Referrer-Policy evita
  // mandar la URL completa a otros sitios; Permissions-Policy apaga
  // cámara, micrófono y ubicación, que la tienda no usa.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // CSP mínima que no rompe Getnet, Supabase ni los videos de
          // YouTube/Spotify: prohíbe plugins (<object>), que otro sitio
          // cambie la base de los links o enmarque la tienda, y que un
          // formulario envíe datos a otro dominio.
          {
            key: "Content-Security-Policy",
            value: "object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
          },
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
