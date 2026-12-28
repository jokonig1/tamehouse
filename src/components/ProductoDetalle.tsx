"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import GuiaTallas from "@/components/GuiaTallas";
import type { Producto, Variante } from "@/lib/types";
import { useCart } from "@/lib/cart";

const formatoPrecio = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
});

const ORDEN_TALLAS = ["XS", "S", "M", "L", "XL", "XXL"];

export default function ProductoDetalle({
  producto,
  variantes,
  imagenUrl,
}: {
  producto: Producto;
  variantes: Variante[];
  imagenUrl: string | null;
}) {
  const tallas = useMemo(() => {
    const disponibles = Array.from(
      new Set(
        variantes
          .map((v) => v.talla?.toUpperCase() ?? null)
          .filter((t): t is string => !!t)
      )
    );
    return disponibles.sort((a, b) => {
      const ia = ORDEN_TALLAS.indexOf(a);
      const ib = ORDEN_TALLAS.indexOf(b);
      if (ia === -1 || ib === -1) return a.localeCompare(b);
      return ia - ib;
    });
  }, [variantes]);

  // Con varias tallas no se marca ninguna: el cliente tiene que elegirla,
  // para que nadie compre una S sin darse cuenta.
  const [talla, setTalla] = useState(tallas.length === 1 ? tallas[0] : null);
  const [avisoTalla, setAvisoTalla] = useState(false);
  const seccionTallas = useRef<HTMLDivElement>(null);
  const [cantidad, setCantidad] = useState(1);
  const [avisoStock, setAvisoStock] = useState(false);

  const { addItem } = useCart();
  const router = useRouter();

  const tieneVariantes = variantes.length > 0;
  const varianteActual = variantes.find((v) => (v.talla?.toUpperCase() ?? null) === talla);
  const stockDisponible = tieneVariantes ? (varianteActual?.stock ?? 0) : null;
  const disponible = tieneVariantes ? !!varianteActual && (stockDisponible ?? 0) > 0 : true;
  const faltaTalla = tallas.length > 1 && talla === null;
  const agotado = tieneVariantes && variantes.every((v) => v.stock <= 0);

  const enOferta = useMemo(
    () =>
      producto.precio_oferta !== null &&
      (producto.oferta_hasta === null ||
        new Date(producto.oferta_hasta).getTime() > new Date().getTime()),
    [producto.precio_oferta, producto.oferta_hasta]
  );
  const precioEfectivo = enOferta ? (producto.precio_oferta as number) : producto.precio;

  function tallaDisponible(t: string) {
    const variante = variantes.find((v) => v.talla?.toUpperCase() === t);
    return (variante?.stock ?? 0) > 0;
  }

  function itemParaCarrito() {
    return {
      id: varianteActual?.id ?? producto.id,
      productoId: producto.id,
      nombre: producto.nombre,
      precio: precioEfectivo,
      talla,
      color: null,
      stockMaximo: stockDisponible,
      imagenUrl,
      enOferta,
    };
  }

  function pedirTalla() {
    setAvisoTalla(true);
    seccionTallas.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function elegirTalla(t: string) {
    const stock = variantes.find((v) => v.talla?.toUpperCase() === t)?.stock ?? 0;
    setTalla(t);
    setAvisoTalla(false);
    setAvisoStock(false);
    // Si la talla nueva tiene menos stock que la cantidad puesta, se ajusta.
    setCantidad((n) => Math.max(1, Math.min(n, stock)));
  }

  function sumarCantidad() {
    if (faltaTalla) return pedirTalla();
    if (stockDisponible !== null && cantidad >= stockDisponible) {
      setAvisoStock(true);
      setTimeout(() => setAvisoStock(false), 2500);
      return;
    }
    setCantidad((n) => n + 1);
  }

  function agregarAlCarrito() {
    if (faltaTalla) return pedirTalla();
    addItem(itemParaCarrito(), cantidad);
    router.push("/carrito");
  }

  function comprarAhora() {
    if (faltaTalla) return pedirTalla();
    addItem(itemParaCarrito(), cantidad);
    router.push("/checkout");
  }

  return (
    <div className="flex max-w-xl flex-col gap-8 lg:gap-5">
      <div>
        <h1 className="titulo text-4xl sm:text-5xl">
          {producto.nombre}
        </h1>
        {enOferta ? (
          <p className="mt-4 flex items-baseline lg:mt-2 gap-3 text-2xl font-bold tabular-nums">
            <span className="text-aviso">{formatoPrecio.format(precioEfectivo)}</span>
            <span className="text-lg font-medium text-humo line-through">
              {formatoPrecio.format(producto.precio)}
            </span>
          </p>
        ) : (
          <p className="mt-4 text-2xl font-bold lg:mt-2 tabular-nums">
            {formatoPrecio.format(producto.precio)}
          </p>
        )}
      </div>

      {agotado && (
        <div className="rounded-xl bg-grafito px-5 py-4 text-base font-semibold text-white">
          Sin stock disponible por el momento.
        </div>
      )}

      {producto.descripcion && (
        <p className="max-w-[60ch] text-lg leading-relaxed">{producto.descripcion}</p>
      )}

      {tallas.length > 0 && (
        <div ref={seccionTallas}>
          <h2 className="text-base font-bold">Talla</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {tallas.map((t) => {
              const disponible = tallaDisponible(t);
              return (
                <button
                  key={t}
                  type="button"
                  disabled={!disponible}
                  aria-pressed={talla === t}
                  onClick={() => elegirTalla(t)}
                  className={`flex h-14 min-w-14 items-center justify-center rounded-xl border-2 px-3 text-lg font-bold transition-colors duration-150 ${
                    !disponible
                      ? "cursor-not-allowed border-white/15 text-humo line-through"
                      : talla === t
                        ? "border-hueso bg-negro text-hueso"
                        : "border-[#6b6b75] hover:border-hueso"
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>
          <p role="alert" className="text-base font-semibold text-aviso">
            {avisoTalla && <span className="mt-2 block">Elige una talla para continuar.</span>}
          </p>
          <GuiaTallas tallas={tallas} variantes={variantes} tallaElegida={talla} />
        </div>
      )}

      <div>
        <h2 className="text-base font-bold">Cantidad</h2>
        <div className="mt-2 flex h-14 w-fit lg:h-12 items-center rounded-xl border-2 border-[#6b6b75]">
          <button
            type="button"
            onClick={() => setCantidad((n) => Math.max(1, n - 1))}
            className="flex h-full w-14 items-center justify-center rounded-lg text-2xl hover:bg-grafito"
            aria-label="Restar"
          >
            −
          </button>
          <span className="w-8 text-center text-lg font-bold tabular-nums">{cantidad}</span>
          <button
            type="button"
            onClick={sumarCantidad}
            className="flex h-full w-14 items-center justify-center rounded-lg text-2xl hover:bg-grafito"
            aria-label="Sumar"
          >
            +
          </button>
        </div>
        {avisoStock && (
          <p className="mt-2 text-base font-semibold text-aviso">No queda más stock disponible.</p>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <button type="button" disabled={agotado || (!faltaTalla && !disponible)} onClick={agregarAlCarrito} className="boton boton-principal w-full">
          Añadir al carrito
        </button>
        <button type="button" disabled={agotado || (!faltaTalla && !disponible)} onClick={comprarAhora} className="boton boton-linea w-full">
          Comprar ahora
        </button>
        <ul className="mt-2 flex flex-col gap-3 text-base text-humo">
          <li className="flex items-center gap-3">
            {/* Candado */}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0 text-hueso" aria-hidden="true">
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            Pago seguro con Getnet
          </li>
          <li className="flex items-center gap-3">
            {/* Camión */}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0 text-hueso" aria-hidden="true">
              <path d="M3 6h11v10H3z" />
              <path d="M14 10h4l3 3v3h-7" />
              <circle cx="7" cy="17.5" r="1.8" />
              <circle cx="17" cy="17.5" r="1.8" />
            </svg>
            Envío rápido y fácil con Chilexpress
          </li>
        </ul>
      </div>
    </div>
  );
}
