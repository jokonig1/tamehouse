import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Imagen que aparece al compartir un link de la tienda (WhatsApp,
// Instagram, Facebook, X). Se genera una sola vez al publicar. Los
// productos usan su propia foto (ver producto/[id]/page.tsx).
export const alt = "Tamehouse — Merch oficial";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const logo = await readFile(join(process.cwd(), "public/images/logooficial.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#000",
          color: "#fff",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse solo acepta <img> */}
        <img src={logoSrc} width={448} height={470} alt="" />
        <div style={{ marginTop: 20, fontSize: 30, letterSpacing: 6, opacity: 0.8 }}>
          MERCH OFICIAL
        </div>
      </div>
    ),
    size
  );
}
