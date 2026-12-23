import type { Variante } from "@/lib/types";

// Tabla de medidas por talla. Sale de las medidas que se cargan en el
// panel para cada variante; si el producto no tiene, no se muestra nada.
export default function GuiaTallas({
  tallas,
  variantes,
  tallaElegida,
}: {
  tallas: string[];
  variantes: Variante[];
  tallaElegida: string | null;
}) {
  const filas = tallas
    .map((talla) => ({
      talla,
      medidas: variantes.find((v) => v.talla?.toUpperCase() === talla)?.medidas ?? [],
    }))
    .filter((f) => f.medidas.length > 0);

  if (filas.length === 0) return null;

  const columnas = Array.from(new Set(filas.flatMap((f) => f.medidas.map((m) => m.etiqueta))));

  return (
    <details className="group mt-4 max-w-md rounded-md border border-black/15">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-md px-4 py-3 text-sm font-semibold text-black transition-opacity hover:opacity-70 [&::-webkit-details-marker]:hidden">
        Guía de tallas
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
          className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
        </svg>
      </summary>

      <div className="px-4 pb-4">
        <table className="w-full text-center text-sm text-black">
          <thead>
            <tr className="border-b border-black/15 text-xs uppercase tracking-wide text-black/60">
              <th scope="col" className="py-2 font-semibold">
                Talla
              </th>
              {columnas.map((c) => (
                <th key={c} scope="col" className="py-2 font-semibold">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr
                key={f.talla}
                className={`border-b border-black/10 last:border-b-0 ${
                  f.talla === tallaElegida ? "bg-black/5" : ""
                }`}
              >
                <th scope="row" className="py-2.5 font-bold">
                  {f.talla}
                </th>
                {columnas.map((c) => (
                  <td key={c} className="py-2.5 tabular-nums">
                    {f.medidas.find((m) => m.etiqueta === c)?.valor ?? "–"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs leading-relaxed text-black/60">
          Son medidas de la prenda extendida, no de tu cuerpo. Compáralas con una que ya te quede
          bien.
        </p>
      </div>
    </details>
  );
}
