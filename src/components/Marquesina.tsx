import Image from "next/image";

function Tira({ palabras, oculta = false }: { palabras: string[]; oculta?: boolean }) {
  // Se repiten hasta cubrir pantallas anchas, aunque haya pocas palabras.
  const veces = Math.ceil(14 / palabras.length);
  const todas = Array.from({ length: veces }, () => palabras).flat();

  return (
    <div className="flex shrink-0 items-center" aria-hidden={oculta || undefined}>
      {todas.map((palabra, i) => (
        <span
          key={i}
          aria-hidden={i >= palabras.length || undefined}
          className="flex items-center"
        >
          <span className="titulo whitespace-nowrap px-5 text-lg text-hueso sm:px-7 sm:text-2xl">
            {palabra}
          </span>
          <Image
            src="/images/logolobo1.webp"
            alt=""
            width={64}
            height={64}
            className="h-7 w-auto opacity-90 sm:h-9"
          />
        </span>
      ))}
    </div>
  );
}

export function Banda({ palabras }: { palabras: string[] }) {
  return (
    <div className="overflow-hidden bg-grafito py-3 sm:py-4">
      <div className="marquesina flex w-max">
        <Tira palabras={palabras} />
        <Tira palabras={palabras} oculta />
      </div>
    </div>
  );
}

// La banda de la portada. Las categorías salen de los productos publicados,
// así que una nueva aparece sola.
export default function Marquesina({ categorias }: { categorias: string[] }) {
  return <Banda palabras={["Merch oficial", ...categorias, "Envíos a todo Chile"]} />;
}
