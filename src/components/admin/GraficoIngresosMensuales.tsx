type Punto = { mes: string; ingresos: number };

type GraficoIngresosMensualesProps = {
  datos: Punto[];
  formatoValor: (n: number) => string;
};

const W = 100;
const H = 36;
const PAD_TOP = 7;
const PAD_BOTTOM = 2;

// Línea + relleno suave para ingresos por mes -- "tendencia en el
// tiempo, una sola serie" pide justo esta forma (área al 10% de
// opacidad, nunca un bloque saturado). Se etiqueta solo el último
// punto (el mes actual): "líneas -> valor al final", el resto lo
// llevan el eje y el título al pasar el mouse.
export default function GraficoIngresosMensuales({
  datos,
  formatoValor,
}: GraficoIngresosMensualesProps) {
  if (datos.length === 0 || datos.every((d) => d.ingresos === 0)) {
    return <p className="text-sm text-zinc-500 dark:text-zinc-400">Sin pedidos todavía.</p>;
  }

  const max = Math.max(...datos.map((d) => d.ingresos), 1);
  const n = datos.length;
  const stepX = n > 1 ? W / (n - 1) : 0;

  const puntos = datos.map((d, i) => ({
    ...d,
    x: n > 1 ? i * stepX : W / 2,
    y: H - PAD_BOTTOM - (d.ingresos / max) * (H - PAD_TOP - PAD_BOTTOM),
  }));

  const linea = puntos.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");
  const area = `${linea} L${puntos[puntos.length - 1].x},${H - PAD_BOTTOM} L${puntos[0].x},${H - PAD_BOTTOM} Z`;
  const ultimo = puntos[puntos.length - 1];

  return (
    <div>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-40 w-full overflow-visible">
          <line
            x1={0}
            y1={H - PAD_BOTTOM}
            x2={W}
            y2={H - PAD_BOTTOM}
            className="stroke-[#e1e0d9] dark:stroke-[#2c2c2a]"
            strokeWidth={0.4}
            vectorEffect="non-scaling-stroke"
          />
          <path d={area} className="fill-zinc-900/[.06] dark:fill-white/10" />
          <path
            d={linea}
            fill="none"
            className="stroke-zinc-900 dark:stroke-white"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          {puntos.map((p) => (
            // Línea de largo cero con punta redonda: se dibuja como un
            // círculo perfecto aunque el gráfico se estire a lo ancho
            // (un <circle> se deformaba en óvalo).
            <line
              key={p.mes}
              x1={p.x}
              y1={p.y}
              x2={p.x}
              y2={p.y}
              className="stroke-zinc-900 dark:stroke-white"
              strokeWidth={8}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            >
              <title>
                {p.mes}: {formatoValor(p.ingresos)}
              </title>
            </line>
          ))}
        </svg>

        <span
          className="absolute -translate-x-1/2 -translate-y-full rounded-md bg-zinc-900 px-2 py-1 text-xs font-semibold text-white dark:bg-white dark:text-zinc-900"
          style={{ left: `${(ultimo.x / W) * 100}%`, top: `${(ultimo.y / H) * 100}%` }}
        >
          {formatoValor(ultimo.ingresos)}
        </span>
      </div>

      <div className="mt-2 flex">
        {datos.map((p) => (
          <span
            key={p.mes}
            className="flex-1 text-center text-xs text-zinc-500 dark:text-zinc-400"
          >
            {p.mes}
          </span>
        ))}
      </div>
    </div>
  );
}
