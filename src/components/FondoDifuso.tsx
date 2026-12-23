"use client";

import { useEffect, useRef } from "react";

// Foto desenfocada para usar de fondo. En vez de blur() de CSS, que el
// navegador recalcula en cada cuadro cuando algo se mueve encima, se dibuja
// una sola vez en un lienzo de pocos píxeles y se estira: se ve igual de
// difusa y animarla (opacidad o tamaño) casi no cuesta.
export default function FondoDifuso({
  url,
  gris = false,
  className = "",
}: {
  url: string;
  gris?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let vigente = true;
    const foto = new Image();
    foto.src = url;
    foto
      .decode()
      .then(() => {
        const lienzo = ref.current;
        const pincel = lienzo?.getContext("2d");
        const chico = document.createElement("canvas");
        const pincelChico = chico.getContext("2d");
        if (!vigente || !lienzo || !pincel || !pincelChico) return;

        // Se achica por mitades para promediar bien los colores.
        let origen: CanvasImageSource = foto;
        for (const lado of [64, 24, 9]) {
          const paso = document.createElement("canvas");
          paso.width = lado;
          paso.height = lado;
          const p = paso.getContext("2d");
          if (!p) return;
          p.imageSmoothingQuality = "high";
          p.drawImage(origen, 0, 0, lado, lado);
          origen = paso;
        }
        // Y se agranda en dos pasos, para que no se noten cuadros.
        chico.width = 36;
        chico.height = 36;
        pincelChico.imageSmoothingQuality = "high";
        pincelChico.drawImage(origen, 0, 0, 36, 36);
        pincel.imageSmoothingQuality = "high";
        pincel.drawImage(chico, 0, 0, lienzo.width, lienzo.height);
        if (gris) {
          pincel.globalCompositeOperation = "saturation";
          pincel.fillStyle = "#808080";
          pincel.fillRect(0, 0, lienzo.width, lienzo.height);
        }
      })
      .catch(() => {
        // Sin foto queda el fondo oscuro de siempre.
      });
    return () => {
      vigente = false;
    };
  }, [url, gris]);

  return (
    <canvas
      ref={ref}
      width={144}
      height={144}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
