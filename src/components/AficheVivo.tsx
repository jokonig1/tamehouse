"use client";

import Image from "next/image";
import { useRef } from "react";

// Afiche que flota y se inclina siguiendo el mouse, como si se tuviera en la
// mano. La inclinación va por variables CSS, sin volver a dibujar React.
export default function AficheVivo({ url, titulo }: { url: string; titulo: string }) {
  const ref = useRef<HTMLDivElement>(null);

  function mover(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || !ref.current) return;
    const caja = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - caja.left) / caja.width;
    const y = (e.clientY - caja.top) / caja.height;
    ref.current.style.setProperty("--giro-y", `${(x - 0.5) * 22}deg`);
    ref.current.style.setProperty("--giro-x", `${(0.5 - y) * 16}deg`);
    ref.current.style.setProperty("--brillo-x", `${x * 100}%`);
    ref.current.style.setProperty("--brillo-y", `${y * 100}%`);
  }

  function soltar() {
    ref.current?.style.setProperty("--giro-y", "-7deg");
    ref.current?.style.setProperty("--giro-x", "3deg");
  }

  return (
    <div onPointerMove={mover} onPointerLeave={soltar} className="flota [perspective:1100px]">
      <div
        ref={ref}
        className="afiche relative aspect-[4/5] w-full overflow-hidden rounded-2xl shadow-[0_2.5rem_5rem_-1rem_rgb(0_0_0/0.85)] ring-1 ring-white/20"
      >
        <Image
          src={url}
          alt={`Afiche ${titulo}`}
          fill
          priority
          sizes="(min-width: 1024px) 28rem, 70vw"
          className="object-cover"
        />
        <div aria-hidden="true" className="afiche-brillo absolute inset-0" />
      </div>
    </div>
  );
}
