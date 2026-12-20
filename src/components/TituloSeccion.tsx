// Título de sección con un acento verde, usado en el home.
export default function TituloSeccion({
  antetitulo,
  titulo,
  id,
  principal = false,
}: {
  antetitulo: string;
  titulo: string;
  id?: string;
  /** true = es el título principal de la página (h1). */
  principal?: boolean;
}) {
  const Encabezado = principal ? "h1" : "h2";
  return (
    <div className="mb-8 flex items-end gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-green-500">{antetitulo}</p>
        <Encabezado id={id} className="mt-2 text-3xl font-extrabold uppercase tracking-tight text-white sm:text-5xl">
          {titulo}
        </Encabezado>
      </div>
      <div className="mb-3 h-px flex-1 bg-gradient-to-r from-green-600/80 via-green-600/20 to-transparent" />
    </div>
  );
}
