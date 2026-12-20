"use client";

import Image from "next/image";
import { urlMiniatura } from "@/lib/miniatura";
import Link from "next/link";
import { useEffect, useState } from "react";
import SeguimientoPedido from "@/components/SeguimientoPedido";
import { supabase } from "@/lib/supabase";

const formatoPrecio = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
});

function imagenDe(item: ItemPedido) {
  const imagenes = item.variantes?.productos?.producto_imagenes ?? [];
  return [...imagenes].sort((a, b) => a.orden - b.orden)[0]?.url ?? null;
}

function formatoFecha(fechaIso: string) {
  const fecha = new Date(fechaIso);
  return fecha.toLocaleDateString("es-CL", { day: "2-digit", month: "long", year: "numeric" });
}

const ESTADOS: Record<string, { label: string; pill: string }> = {
  pendiente_pago: { label: "Pago pendiente", pill: "bg-amber-500/15 text-amber-300" },
  pagado: { label: "Pagado", pill: "bg-emerald-500/15 text-emerald-300" },
  preparando: { label: "Preparando", pill: "bg-purple-100 text-purple-700" },
  despachado: { label: "Despachado", pill: "bg-blue-500/15 text-blue-300" },
  entregado: { label: "Entregado", pill: "bg-green-500/15 text-green-300" },
  fallido: { label: "Pago rechazado", pill: "bg-red-500/15 text-red-300" },
};

type ItemPedido = {
  id: string;
  cantidad: number;
  precio_unitario: number;
  variantes: {
    talla: string | null;
    productos: {
      nombre: string;
      producto_imagenes: { url: string; orden: number }[];
    } | null;
  } | null;
};

type Pedido = {
  id: string;
  estado: string;
  total: number;
  created_at: string;
  numero_seguimiento: string | null;
  modalidad_entrega: string | null;
  direccion: string | null;
  comuna: string | null;
  sucursal_destino_nombre: string | null;
  sucursal_destino_direccion: string | null;
  servicio_envio: string | null;
  costo_envio: number | null;
  descuento_aplicado: number | null;
  tracking_url: string | null;
  pedido_items: ItemPedido[];
};

// El link de seguimiento lo guarda el servidor al generar la guía; igual
// solo se muestra si es una dirección https, por si acaso.
function linkSeguro(url: string | null) {
  if (!url) return null;
  try {
    return new URL(url).protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

function Entrega({ pedido }: { pedido: Pedido }) {
  const enSucursal = pedido.modalidad_entrega === "sucursal";
  const seguimiento = linkSeguro(pedido.tracking_url);

  return (
    <div className="mt-4 flex flex-col gap-1 border-t border-white/10 pt-4 text-sm">
      <p className="font-semibold">{enSucursal ? "Retiro en sucursal Chilexpress" : "Despacho a domicilio"}</p>
      {enSucursal ? (
        <p className="text-white/60">
          {pedido.sucursal_destino_nombre ?? "Sucursal Chilexpress"}
          {pedido.sucursal_destino_direccion ? ` · ${pedido.sucursal_destino_direccion}` : ""}
          <br />
          <span className="text-xs text-white/50">Lleva tu carnet para retirar.</span>
        </p>
      ) : (
        pedido.direccion && (
          <p className="text-white/60">
            {pedido.direccion}
            {pedido.comuna ? `, ${pedido.comuna}` : ""}
          </p>
        )
      )}
      {seguimiento && (
        <a
          href={seguimiento}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 w-fit font-medium underline hover:opacity-70"
        >
          Seguir mi envío en Chilexpress
        </a>
      )}
    </div>
  );
}

export default function Page() {
  const [pedidos, setPedidos] = useState<Pedido[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expandidos, setExpandidos] = useState<Set<string>>(new Set());

  function alternarExpandido(id: string) {
    setExpandidos((prev) => {
      const siguiente = new Set(prev);
      if (siguiente.has(id)) siguiente.delete(id);
      else siguiente.add(id);
      return siguiente;
    });
  }

  useEffect(() => {
    async function cargar() {
      const { data: usuario } = await supabase.auth.getUser();
      if (!usuario.user) {
        setPedidos([]);
        return;
      }

      const { data, error: errorConsulta } = await supabase
        .from("pedidos")
        .select(
          "id, estado, total, created_at, numero_seguimiento, modalidad_entrega, direccion, comuna, sucursal_destino_nombre, sucursal_destino_direccion, servicio_envio, costo_envio, descuento_aplicado, tracking_url, pedido_items(id, cantidad, precio_unitario, variantes(talla, productos(nombre, producto_imagenes(url, orden))))"
        )
        .eq("cliente_id", usuario.user.id)
        .order("created_at", { ascending: false });

      if (errorConsulta) {
        setError("No pudimos cargar tus pedidos.");
        return;
      }

      setPedidos((data as unknown as Pedido[] | null) ?? []);
    }

    cargar();
  }, []);

  return (
    <div>
      <h1 className="text-3xl font-extrabold uppercase tracking-tight">Mis pedidos</h1>

      {error && (
        <div className="mt-8 rounded-lg border border-red-500/30 bg-red-500/10 p-6">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      {!error && pedidos === null && (
        <p className="mt-8 text-sm text-white/50">Cargando...</p>
      )}

      {!error && pedidos !== null && pedidos.length === 0 && (
        <div className="mt-8 rounded-lg border border-white/10 p-6">
          <p className="text-sm text-white/50">Todavía no tienes pedidos.</p>
          <Link href="/" className="mt-2 inline-block text-sm font-medium underline hover:opacity-70">
            Ir a la tienda
          </Link>
        </div>
      )}

      {!error && pedidos !== null && pedidos.length > 0 && (
        <div className="mt-8 flex flex-col gap-4">
          {pedidos.map((pedido) => {
            const estado = ESTADOS[pedido.estado] ?? { label: pedido.estado, pill: "bg-zinc-800 text-white/75" };
            return (
              <div key={pedido.id} className="rounded-lg border border-white/10 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-white/50">{formatoFecha(pedido.created_at)}</p>
                    <p className="text-xs text-white/40">Pedido #{pedido.id.slice(0, 8)}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-widest ${estado.pill}`}>
                    {estado.label}
                  </span>
                </div>

                <ul className="mt-4 flex flex-col gap-4 border-t border-white/10 pt-4">
                  {pedido.pedido_items.map((item) => {
                    const imagenUrl = imagenDe(item);
                    return (
                      <li key={item.id} className="flex items-center gap-4">
                        <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-md bg-white/5">
                          {imagenUrl && (
                            <Image
                              src={urlMiniatura(imagenUrl)}
                              alt={item.variantes?.productos?.nombre ?? "Producto"}
                              fill
                              sizes="56px"
                              className="object-cover"
                            />
                          )}
                        </div>
                        <span className="flex-1 text-sm">
                          {item.variantes?.productos?.nombre ?? "Producto"}
                          {item.variantes?.talla ? ` · Talla ${item.variantes.talla}` : ""}
                          {` × ${item.cantidad}`}
                        </span>
                        <span className="text-sm text-white/60">
                          {formatoPrecio.format(item.precio_unitario * item.cantidad)}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-4 flex flex-col gap-1 border-t border-white/10 pt-4 text-sm">
                  {pedido.costo_envio !== null && (
                    <div className="flex justify-between text-white/60">
                      <span>Envío</span>
                      <span>{formatoPrecio.format(pedido.costo_envio)}</span>
                    </div>
                  )}
                  {(pedido.descuento_aplicado ?? 0) > 0 && (
                    <div className="flex justify-between text-white/60">
                      <span>Descuento</span>
                      <span>−{formatoPrecio.format(pedido.descuento_aplicado as number)}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-base font-semibold">
                    <span>Total</span>
                    <span>{formatoPrecio.format(pedido.total)}</span>
                  </div>
                </div>

                <Entrega pedido={pedido} />

                <button
                  type="button"
                  onClick={() => alternarExpandido(pedido.id)}
                  className="mt-4 text-sm font-medium underline hover:opacity-70"
                >
                  {expandidos.has(pedido.id) ? "Ver menos" : "Ver más"}
                </button>

                {expandidos.has(pedido.id) && (
                  <div className="mt-4 border-t border-white/10 pt-4">
                    <SeguimientoPedido
                      estado={pedido.estado}
                      fechaCreacion={pedido.created_at}
                      numeroSeguimiento={pedido.numero_seguimiento}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
