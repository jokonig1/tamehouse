import type { Metadata } from "next";
import { Archivo, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { URL_SITIO } from "@/lib/sitio";

// Geist solo la usa el panel: sin precarga, la tienda no la descarga.
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  preload: false,
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  preload: false,
});

// Letra de la tienda. El eje "wdth" permite usar la misma familia
// ancha en los títulos y normal en el texto.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

// Títulos y vista previa al compartir. Cada página pone su propio
// título y la plantilla le agrega " | Tamehouse" (ej. "Catálogo |
// Tamehouse"). La imagen al compartir sale de opengraph-image.tsx.
export const metadata: Metadata = {
  metadataBase: new URL(URL_SITIO),
  title: {
    default: "Tamehouse — Merch oficial",
    template: "%s | Tamehouse",
  },
  description: "Merch oficial — poleras, vinilos y más.",
  openGraph: {
    type: "website",
    locale: "es_CL",
    siteName: "Tamehouse",
    title: "Tamehouse — Merch oficial",
    description: "Merch oficial — poleras, vinilos y más.",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} ${archivo.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
