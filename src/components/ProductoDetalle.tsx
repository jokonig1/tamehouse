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

  const claseBoton =
    "flex h-11 items-center justify-center rounded-md border border-black bg-white text-sm font-semibold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white disabled:cursor-not-allowed disabled:border-black/20 disabled:text-black/30 disabled:hover:bg-white";

  return (
    <div className="flex flex-col gap-5">
      <div>
        {producto.categoria && (
          <span className="text-xs font-medium uppercase tracking-[0.3em] text-black">
            {producto.categoria}
          </span>
        )}
        <h1 className="mt-2 text-3xl font-extrabold uppercase tracking-tight text-black sm:text-4xl">
          {producto.nombre}
        </h1>
        {enOferta ? (
          <p className="mt-2 flex items-baseline gap-2 text-xl font-semibold">
            <span className="text-red-600">{formatoPrecio.format(precioEfectivo)}</span>
            <span className="text-base font-medium text-black/40 line-through">
              {formatoPrecio.format(producto.precio)}
            </span>
          </p>
        ) : (
          <p className="mt-2 text-xl font-semibold text-black">
            {formatoPrecio.format(producto.precio)}
          </p>
        )}
      </div>

      {agotado && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          Sin stock disponible por el momento.
        </div>
      )}

      {producto.descripcion && (
        <p className="max-w-md text-sm text-black">{producto.descripcion}</p>
      )}

      {tallas.length > 0 && (
        <div ref={seccionTallas}>
          <h2 className="text-xs font-medium uppercase tracking-widest text-black">Talla</h2>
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
                  className={`flex h-10 w-10 items-center justify-center rounded-md border text-sm font-medium transition-colors ${
                    !disponible
                      ? "cursor-not-allowed border-black/10 text-black/30 line-through"
                      : talla === t
                        ? "border-black bg-black text-white"
                        : "border-black/20 text-black hover:border-black/50"
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>
          <p role="alert" className="text-sm font-medium text-red-600">
            {avisoTalla && <span className="mt-2 block">Elige una talla para continuar.</span>}
          </p>
          <GuiaTallas tallas={tallas} variantes={variantes} tallaElegida={talla} />
        </div>
      )}

      <div>
        <h2 className="text-xs font-medium uppercase tracking-widest text-black">Cantidad</h2>
        <div className="mt-2 flex h-10 w-fit items-center rounded-md border border-black/20">
          <button
            type="button"
            onClick={() => setCantidad((n) => Math.max(1, n - 1))}
            className="flex h-full w-10 items-center justify-center text-lg text-black hover:opacity-70"
            aria-label="Restar"
          >
            −
          </button>
          <span className="w-8 text-center text-sm font-medium text-black">{cantidad}</span>
          <button
            type="button"
            onClick={sumarCantidad}
            className="flex h-full w-10 items-center justify-center text-lg text-black hover:opacity-70"
            aria-label="Sumar"
          >
            +
          </button>
        </div>
        {avisoStock && (
          <p className="mt-2 text-xs text-red-600">No queda más stock disponible.</p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <button type="button" disabled={agotado || (!faltaTalla && !disponible)} onClick={agregarAlCarrito} className={claseBoton}>
          Añadir al carrito
        </button>
        <button type="button" disabled={agotado || (!faltaTalla && !disponible)} onClick={comprarAhora} className={claseBoton}>
          Comprar ahora
        </button>
      </div>
    </div>
  );
}
