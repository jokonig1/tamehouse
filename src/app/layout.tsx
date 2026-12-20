import type { Metadata } from "next";
import { Caveat, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { URL_SITIO } from "@/lib/sitio";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const caveat = Caveat({
  variable: "--font-handwriting",
  subsets: ["latin"],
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
      className={`${geistSans.variable} ${geistMono.variable} ${caveat.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
