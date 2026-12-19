import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
