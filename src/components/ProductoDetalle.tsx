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

  const claseBotonPrincipal =
    "flex h-12 items-center justify-center rounded-full bg-green-500 text-sm font-bold uppercase tracking-widest text-black shadow-[0_0_30px_rgba(34,197,94,0.35)] transition-all hover:scale-[1.02] hover:bg-green-400 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/30 disabled:shadow-none disabled:hover:scale-100";
  const claseBotonSecundario =
    "flex h-12 items-center justify-center rounded-full bg-white/5 text-sm font-bold uppercase tracking-widest text-white ring-1 ring-white/20 transition-colors hover:bg-white/10 hover:ring-green-500/60 disabled:cursor-not-allowed disabled:text-white/30 disabled:ring-white/10 disabled:hover:bg-white/5";

  return (
    <div className="flex flex-col gap-5">
      <div>
        {producto.categoria && (
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-green-500">
            {producto.categoria}
          </span>
        )}
        <h1 className="mt-2 text-3xl font-extrabold uppercase tracking-tight text-white sm:text-5xl">
          {producto.nombre}
        </h1>
        {enOferta ? (
          <p className="mt-3 flex items-baseline gap-2 text-2xl font-bold">
            <span className="text-red-400">{formatoPrecio.format(precioEfectivo)}</span>
            <span className="text-base font-medium text-white/40 line-through">
              {formatoPrecio.format(producto.precio)}
            </span>
          </p>
        ) : (
          <p className="mt-3 text-2xl font-bold text-white">
            {formatoPrecio.format(producto.precio)}
          </p>
        )}
      </div>

      {agotado && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-medium text-red-300">
          Sin stock disponible por el momento.
        </div>
      )}

      {producto.descripcion && (
        <p className="max-w-md text-sm leading-relaxed text-white/75">{producto.descripcion}</p>
      )}

      {tallas.length > 0 && (
        <div ref={seccionTallas}>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-white/60">Talla</h2>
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
                  className={`flex h-11 w-11 items-center justify-center rounded-full border text-sm font-semibold transition-all ${
                    !disponible
                      ? "cursor-not-allowed border-white/10 text-white/25 line-through"
                      : talla === t
                        ? "border-green-500 bg-green-500 text-black shadow-[0_0_20px_rgba(34,197,94,0.4)]"
                        : "border-white/20 text-white hover:border-green-500/60"
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>
          <p role="alert" className="text-sm font-medium text-red-400">
            {avisoTalla && <span className="mt-2 block">Elige una talla para continuar.</span>}
          </p>
          <GuiaTallas tallas={tallas} variantes={variantes} tallaElegida={talla} />
        </div>
      )}

      <div>
        <h2 className="text-xs font-semibold uppercase tracking-widest text-white/60">Cantidad</h2>
        <div className="mt-2 flex h-11 w-fit items-center rounded-full border border-white/20 bg-white/5">
          <button
            type="button"
            onClick={() => setCantidad((n) => Math.max(1, n - 1))}
            className="flex h-full w-10 items-center justify-center text-lg text-white transition-colors hover:text-green-400"
            aria-label="Restar"
          >
            −
          </button>
          <span className="w-8 text-center text-sm font-semibold text-white">{cantidad}</span>
          <button
            type="button"
            onClick={sumarCantidad}
            className="flex h-full w-10 items-center justify-center text-lg text-white transition-colors hover:text-green-400"
            aria-label="Sumar"
          >
            +
          </button>
        </div>
        {avisoStock && (
          <p className="mt-2 text-xs text-red-400">No queda más stock disponible.</p>
        )}
      </div>

      <div className="flex flex-col gap-3 pt-2">
        <button type="button" disabled={agotado || (!faltaTalla && !disponible)} onClick={agregarAlCarrito} className={claseBotonSecundario}>
          Añadir al carrito
        </button>
        <button type="button" disabled={agotado || (!faltaTalla && !disponible)} onClick={comprarAhora} className={claseBotonPrincipal}>
          Comprar ahora
        </button>
      </div>
    </div>
  );
}
