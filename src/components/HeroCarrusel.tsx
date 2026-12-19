"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useHero } from "@/lib/hero";
import type { HeroSlide } from "@/lib/heroSlides";

// Fallback si todavia no hay imagenes cargadas desde /admin/hero.
const SLIDES_POR_DEFECTO = [
  { url: "/images/fotoinicio3.webp", logo_oscuro: true, foco_movil_x: 50 },
  { url: "/images/fotoinicio1.webp", logo_oscuro: false, foco_movil_x: 50 },
  { url: "/images/fotoinicio2.webp", logo_oscuro: true, foco_movil_x: 50 },
];

const INTERVALO_MS = 5000;

interface HeroCarruselProps {
  slides: HeroSlide[];
}

export default function HeroCarrusel({ slides }: HeroCarruselProps) {
  const [indice, setIndice] = useState(0);
  const { setLogoOscuro } = useHero();

  const slidesAMostrar = slides.length > 0 ? slides : SLIDES_POR_DEFECTO;

  useEffect(() => {
    setLogoOscuro(slidesAMostrar[indice]?.logo_oscuro ?? false);
  }, [indice, slidesAMostrar, setLogoOscuro]);

  useEffect(() => {
    const intervalo = setInterval(() => {
      setIndice((i) => (i + 1) % slidesAMostrar.length);
    }, INTERVALO_MS);
    return () => clearInterval(intervalo);
  }, [slidesAMostrar]);

  return (
    <>
      {slidesAMostrar.map((slide, i) => (
        <Image
          key={slide.url}
          src={slide.url}
          alt="Aerstame"
          fill
          priority={i === 0}
          sizes="100vw"
          style={{ objectPosition: `${slide.foco_movil_x}% top` }}
          className={`absolute inset-0 object-cover transition-opacity duration-1000 sm:object-top! ${
            i === indice ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}

      {slidesAMostrar.length > 1 && (
        <div className="absolute inset-x-0 bottom-1 z-10 flex items-center justify-center gap-2 sm:hidden">
          {slidesAMostrar.map((slide, i) => (
            <span
              key={slide.url}
              className={`h-1.5 w-1.5 rounded-full transition-colors ${
                i === indice ? "bg-white" : "bg-white/40"
              }`}
            />
          ))}
        </div>
      )}
    </>
  );
}
