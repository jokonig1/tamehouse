"use client";

import { useLayoutEffect, useRef } from "react";

// Título cuyas letras suben una tras otra cuando aparece en pantalla.
// El texto viene completo desde el servidor: sin JavaScript, o con "reducir
// movimiento" activado, se ve quieto y normal. Para repetir el movimiento al
// cambiar el texto, se le pone el texto como key.
export default function TituloAnimado({
  texto,
  nivel: Nivel = "h2",
  className = "",
}: {
  texto: string;
  nivel?: "h1" | "h2";
  className?: string;
}) {
  const ref = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const titulo = ref.current;
    if (!titulo) return;

    titulo.dataset.letras = "espera";
    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (!entrada.isIntersecting) return;
        titulo.dataset.letras = "entran";
        observador.disconnect();
      },
      { rootMargin: "0px 0px -12% 0px" }
    );
    observador.observe(titulo);
    return () => observador.disconnect();
  }, []);

  const palabras = texto.split(" ");
  // Los textos largos no demoran más que los cortos en terminar de entrar.
  const paso = Math.min(45, 500 / texto.length);

  return (
    <Nivel ref={ref} aria-label={texto} className={`titulo letras ${className}`}>
      {palabras.map((palabra, p) => {
        const previas = palabras.slice(0, p).join(" ").length + (p > 0 ? 1 : 0);
        return (
          <span key={p} aria-hidden="true">
            {p > 0 && " "}
            <span className="inline-flex max-w-full flex-wrap">
              {Array.from(palabra).map((letra, l) => (
                <span
                  key={l}
                  className="letra"
                  style={{ animationDelay: `${Math.round((previas + l) * paso)}ms` }}
                >
                  {letra}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </Nivel>
  );
}
