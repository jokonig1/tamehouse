// Avisos de cambios en el carrito (precio, stock, producto retirado)
// que devuelve useRevisionCarrito().
export default function AvisosCarrito({ avisos }: { avisos: string[] }) {
  if (avisos.length === 0) return null;
  return (
    <div role="status" className="rounded-xl border border-amber-200/30 bg-amber-200/10 p-4 text-sm text-amber-100">
      <p className="font-medium">Actualizamos tu carrito:</p>
      <ul className="mt-1 list-disc pl-5">
        {avisos.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ul>
    </div>
  );
}
