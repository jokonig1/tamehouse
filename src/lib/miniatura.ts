// Cada foto de producto se guarda en dos tamaños (ver comprimirImagen.ts
// y scripts/cargar-catalogo.mjs): "-full" (1600 px, ficha de producto) y
// "-thumb" (800 px). Donde la foto se ve chica (catálogo, carrito,
// checkout, historial de pedidos, listas del panel) se usa la miniatura,
// que pesa entre 3 y 5 veces menos. Las fotos subidas antes de la
// compresión no tienen miniatura: esas se devuelven tal cual.
const CON_MINIATURA = /-full\.(webp|jpg)$/;

export function urlMiniatura(url: string): string {
  return CON_MINIATURA.test(url) ? url.replace(CON_MINIATURA, "-thumb.$1") : url;
}
