import type { ReactNode } from "react";

type StatTileProps = {
  label: string;
  value: string;
  delta?: { texto: string; esBueno: boolean } | null;
  alerta?: boolean;
  icono?: ReactNode;
  // Clases Tailwind bg-*, una por modo -- el fondo de la insignia del
  // ícono. Puramente identificativo (no es una métrica de estado), por
  // eso no se usa la paleta de status acá salvo cuando alerta=true.
  color?: string;
  // La métrica más importante del dashboard se destaca con fondo
  // oscuro -- "el número que lidera" (ver hero figure en la guía).
  destacado?: boolean;
};

export default function StatTile({
  label,
  value,
  delta,
  alerta,
  icono,
  color,
  destacado,
}: StatTileProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl p-5 ${
        destacado
          ? "bg-black text-white"
          : "border border-zinc-200 bg-white dark:border-white/[.145] dark:bg-zinc-900"
      }`}
    >
      {icono && (
        <div
          className={`absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-lg ${
            destacado ? "bg-white/10 text-white" : `${color ?? "bg-black/5 dark:bg-white/10"} text-white`
          }`}
        >
          {icono}
        </div>
      )}

      <p
        className={`max-w-[70%] text-sm font-medium ${
          destacado ? "text-white/60" : "text-zinc-500 dark:text-zinc-400"
        }`}
      >
        {label}
      </p>
      <p
        className={`mt-3 text-3xl font-semibold tabular-nums tracking-tight ${
          alerta
            ? "text-[#d03b3b] dark:text-[#e66767]"
            : destacado
            ? "text-white"
            : "text-zinc-900 dark:text-zinc-100"
        }`}
      >
        {value}
      </p>
      {delta && (
        <p
          className={`mt-1.5 text-sm font-medium ${
            delta.esBueno
              ? destacado
                ? "text-[#0ca30c]"
                : "text-[#006300] dark:text-[#0ca30c]"
              : "text-[#d03b3b] dark:text-[#e66767]"
          }`}
        >
          {delta.texto}
        </p>
      )}
    </div>
  );
}
