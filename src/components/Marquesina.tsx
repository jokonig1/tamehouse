// Franja verde con texto que se desplaza, entre el hero y la tienda.
const PALABRAS = ["Merch oficial", "Vinilos", "Poleras", "Polerones", "CDs", "Accesorios", "Envíos a todo Chile"];

function Tira({ oculta = false }: { oculta?: boolean }) {
  return (
    <div className="flex shrink-0 items-center" aria-hidden={oculta || undefined}>
      {PALABRAS.map((p) => (
        <span key={p} className="flex items-center">
          <span className="px-6 text-sm font-extrabold uppercase tracking-[0.25em] text-white sm:text-base">
            {p}
          </span>
          <svg viewBox="0 0 24 24" className="h-3 w-3 fill-white/70" aria-hidden="true">
            <path d="M12 2l2.6 7.4H22l-6 4.6 2.3 7.5L12 17l-6.3 4.5L8 14 2 9.4h7.4z" />
          </svg>
        </span>
      ))}
    </div>
  );
}

export default function Marquesina() {
  return (
    <div className="relative overflow-hidden border-y border-green-500/30 bg-gradient-to-r from-green-800 via-green-600 to-green-800 py-3 shadow-[0_0_40px_rgba(34,197,94,0.35)]">
      <div className="flex w-max animate-marquesina">
        <Tira />
        <Tira oculta />
      </div>
    </div>
  );
}
