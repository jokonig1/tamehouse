import TarjetaProducto from "@/components/TarjetaProducto";
import type { Producto } from "@/lib/productos";

const COLUMNAS: Record<number, string> = {
  1: "lg:flex-1 lg:grid-cols-1",
  2: "lg:flex-1 lg:grid-cols-2",
  3: "lg:flex-1 lg:grid-cols-3",
};

// Entre 4, 5 y 6 columnas, elige la que deja la última fila más llena, para
// que la grilla no quede coja cuando se agregan o se quitan productos.
function columnas(total: number) {
  if (total === 4) return "lg:grid-cols-4";
  const llenado = (n: number) => (total % n === 0 ? 1 : (total % n) / n);
  return llenado(6) >= llenado(5)
    ? "lg:grid-cols-4 xl:grid-cols-6"
    : "lg:grid-cols-4 xl:grid-cols-5";
}

export default function ProductGrid({
  productos,
  mensajeVacio = "Pronto disponible.",
  pocos = false,
}: {
  productos: Producto[];
  mensajeVacio?: string;
  /** Hasta 3 productos: se reparten todo el ancho disponible. */
  pocos?: boolean;
}) {
  if (productos.length === 0) {
    return <p className="text-lg">{mensajeVacio}</p>;
  }

  return (
    <div
      className={`grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-10 ${
        pocos ? COLUMNAS[productos.length] : columnas(productos.length)
      }`}
    >
      {productos.map((producto) => (
        <div key={producto.id} className="sube">
          {pocos ? (
            <TarjetaProducto
              producto={producto}
              formato="aspect-[4/5] lg:aspect-square 2xl:aspect-auto 2xl:h-[25rem]"
              sizes="(min-width: 1024px) 40vw, 50vw"
              grande
              doble={productos.length === 1}
            />
          ) : (
            <TarjetaProducto producto={producto} formato="aspect-[4/5] lg:aspect-square 2xl:aspect-[10/9]" />
          )}
        </div>
      ))}
    </div>
  );
}
