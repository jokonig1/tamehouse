"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import PedidoRow from "@/components/admin/PedidoRow";
import DescargarVentasMes from "@/components/admin/DescargarVentasMes";
import SaldoEnvia from "@/components/admin/SaldoEnvia";
import type { EstadoGuia, EstadoPedido, PedidoListado } from "@/lib/types";

type FiltroEstado = "todos" | EstadoPedido;

const formatoPrecio = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" });
const POR_PAGINA = 10;

const PESTANAS: { valor: FiltroEstado; label: string }[] = [
  { valor: "todos", label: "Todos" },
  { valor: "pagado", label: "Nuevos" },
  { valor: "preparando", label: "Preparando" },
  { valor: "despachado", label: "En camino" },
  { valor: "entregado", label: "Entregados" },
];

function esEsteMes(fechaIso: string) {
  const fecha = new Date(fechaIso);
  const ahora = new Date();
  return fecha.getFullYear() === ahora.getFullYear() && fecha.getMonth() === ahora.getMonth();
}

interface PedidoConsulta {
  id: string;
  cliente_id: string | null;
  estado: EstadoPedido;
  total: number;
  direccion: string | null;
  comuna: string | null;
  comuna_code: string | null;
  calle: string | null;
  numero: string | null;
  depto: string | null;
  destinatario_nombre: string | null;
  destinatario_telefono: string | null;
  destinatario_email: string | null;
  servicio_type_code: number | null;
  retiro_oficina_code: number | null;
  retiro_oficina_nombre: string | null;
  numero_seguimiento: string | null;
  codigo_descuento: string | null;
  descuento_aplicado: number;
  created_at: string;
  courier: string | null;
  servicio_envio: string | null;
  estado_guia: EstadoGuia;
  error_guia: string | null;
  etiqueta_url: string | null;
  tracking_url: string | null;
  pedido_items: { count: number }[];
}

export default function PedidosPage() {
  const [pedidos, setPedidos] = useState<PedidoListado[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstado>("todos");
  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(1);

  const cargarPedidos = useCallback(async () => {
    setCargando(true);
    const { data, error } = await supabase
      .from("pedidos")
      .select(
        "id, cliente_id, estado, total, direccion, comuna, comuna_code, calle, numero, depto, destinatario_nombre, destinatario_telefono, destinatario_email, servicio_type_code, retiro_oficina_code, retiro_oficina_nombre, numero_seguimiento, codigo_descuento, descuento_aplicado, created_at, courier, servicio_envio, estado_guia, error_guia, etiqueta_url, tracking_url, modalidad_entrega, sucursal_destino_codigo, sucursal_destino_nombre, sucursal_destino_direccion, pedido_items(count)"
      )
      // Solo pedidos con el pago confirmado. Los "pendiente_pago" (el
      // cliente no terminó de pagar) y "fallido" (Getnet rechazó) no se
      // preparan ni cuentan como ingreso; antes aparecían marcados como
      // "Pagado" porque el selector no tiene esos estados.
      .in("estado", ["pagado", "preparando", "despachado", "entregado"])
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
      setCargando(false);
      return;
    }

    const filas = (data ?? []) as unknown as PedidoConsulta[];

    const clienteIds = Array.from(
      new Set(filas.map((p) => p.cliente_id).filter((id): id is string => Boolean(id)))
    );

    let nombresPorId: Record<string, string> = {};
    if (clienteIds.length) {
      const { data: perfiles } = await supabase
        .from("perfiles")
        .select("id, nombre")
        .in("id", clienteIds);
      nombresPorId = Object.fromEntries(
        (perfiles ?? []).map((p) => [p.id, p.nombre ?? "Cliente"])
      );
    }

    setPedidos(
      filas.map((p) => ({
        id: p.id,
        cliente_id: p.cliente_id,
        estado: p.estado,
        total: p.total,
        direccion: p.direccion,
        comuna: p.comuna,
        comuna_code: p.comuna_code,
        calle: p.calle,
        numero: p.numero,
        depto: p.depto,
        destinatario_nombre: p.destinatario_nombre,
        destinatario_telefono: p.destinatario_telefono,
        destinatario_email: p.destinatario_email,
        servicio_type_code: p.servicio_type_code,
        retiro_oficina_code: p.retiro_oficina_code,
        retiro_oficina_nombre: p.retiro_oficina_nombre,
        numero_seguimiento: p.numero_seguimiento,
        courier: p.courier,
        servicio_envio: p.servicio_envio,
        estado_guia: p.estado_guia,
        error_guia: p.error_guia,
        etiqueta_url: p.etiqueta_url,
        tracking_url: p.tracking_url,
        codigo_descuento: p.codigo_descuento,
        descuento_aplicado: p.descuento_aplicado,
        created_at: p.created_at,
        itemsCount: p.pedido_items?.[0]?.count ?? 0,
        clienteNombre: p.cliente_id ? (nombresPorId[p.cliente_id] ?? null) : null,
      }))
    );
    setCargando(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial de datos al montar
    cargarPedidos();
  }, [cargarPedidos]);

  const resumen = useMemo(() => {
    const esteMes = pedidos.filter((p) => esEsteMes(p.created_at));
    return {
      totalesEsteMes: esteMes.length,
      nuevos: pedidos.filter((p) => p.estado === "pagado").length,
      ingresosEsteMes: esteMes.reduce((suma, p) => suma + p.total, 0),
    };
  }, [pedidos]);

  const conteosPorEstado = useMemo(() => {
    const conteos: Record<FiltroEstado, number> = {
      todos: pedidos.length,
      pagado: 0,
      preparando: 0,
      despachado: 0,
      entregado: 0,
    };
    for (const p of pedidos) conteos[p.estado]++;
    return conteos;
  }, [pedidos]);

  const pedidosFiltrados = useMemo(() => {
    const busquedaNormalizada = busqueda.trim().toLowerCase();
    return pedidos.filter((p) => {
      if (filtroEstado !== "todos" && p.estado !== filtroEstado) return false;
      if (
        busquedaNormalizada &&
        !p.id.toLowerCase().includes(busquedaNormalizada) &&
        !(p.clienteNombre ?? "").toLowerCase().includes(busquedaNormalizada)
      )
        return false;
      return true;
    });
  }, [pedidos, filtroEstado, busqueda]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- vuelve a la pagina 1 cuando cambian los filtros
    setPagina(1);
  }, [filtroEstado, busqueda]);

  const totalPaginas = Math.max(1, Math.ceil(pedidosFiltrados.length / POR_PAGINA));
  const paginaSegura = Math.min(pagina, totalPaginas);
  const pedidosPagina = pedidosFiltrados.slice(
    (paginaSegura - 1) * POR_PAGINA,
    paginaSegura * POR_PAGINA
  );


  // Aviso de pedidos nuevos (pagados, sin preparar) y, aparte, de guías
  // que fallaron (sin saldo en Envia o error). La compra nunca se bloquea
  // por esto: la guía se vuelve a generar desde el pedido.
  const nuevos = pedidos.filter((p) => p.estado === "pagado").length;
  const conProblemaGuia = pedidos.filter(
    (p) =>
      (p.estado === "pagado" || p.estado === "preparando") &&
      !p.numero_seguimiento &&
      (p.estado_guia === "sin_saldo" || p.estado_guia === "error")
  );
  return (
    <div>
      <nav className="mb-2 text-xs text-zinc-500 dark:text-zinc-400">
        <Link href="/admin/pedidos" className="hover:text-black dark:hover:text-white">
          Panel admin
        </Link>
        <span className="mx-1.5">/</span>
        <span className="text-zinc-900 dark:text-zinc-100">Pedidos</span>
      </nav>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white">Pedidos</h1>
        <DescargarVentasMes />
      </div>

      {(nuevos > 0 || conProblemaGuia.length > 0) && (
        <div className="mb-6 flex flex-col gap-2">
          {nuevos > 0 && (
            <button
              type="button"
              onClick={() => setFiltroEstado("pagado")}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-left text-sm text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200 dark:hover:bg-amber-950/70"
            >
              <span className="font-semibold">
                {nuevos === 1 ? "¡Hay 1 pedido nuevo!" : `¡Hay ${nuevos} pedidos nuevos!`}
              </span>
              <span className="text-xs font-medium underline underline-offset-2">Ver</span>
            </button>
          )}
          {conProblemaGuia.length > 0 && (
            <p className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200">
              {conProblemaGuia.some((p) => p.estado_guia === "sin_saldo")
                ? "No se pudo generar la guía de envío por falta de saldo en Envia. Recarga saldo y vuelve a generarla desde el pedido."
                : "No se pudo generar la guía de envío de algún pedido. Ábrelo y vuelve a intentarlo."}
            </p>
          )}
        </div>
      )}

      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-white dark:border-white/[.145] dark:bg-zinc-900 p-5">
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Pedidos este mes</p>
          <p className="mt-3 text-3xl font-semibold tabular-nums tracking-tight">
            {resumen.totalesEsteMes}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white dark:border-white/[.145] dark:bg-zinc-900 p-5">
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Pedidos nuevos</p>
          <p className="mt-3 text-3xl font-semibold tabular-nums tracking-tight text-yellow-700 dark:text-yellow-400">
            {resumen.nuevos}
          </p>
        </div>
        {/* Saldo de Envia: cada guía de despacho se paga desde ahí. */}
        <SaldoEnvia compacto />
        <div className="rounded-xl border border-zinc-200 bg-white dark:border-white/[.145] dark:bg-zinc-900 p-5">
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Ingresos este mes</p>
          <p className="mt-3 text-3xl font-semibold tabular-nums tracking-tight text-green-700 dark:text-green-400">
            {formatoPrecio.format(resumen.ingresosEsteMes)}
          </p>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {PESTANAS.map((pestana) => {
            const activa = filtroEstado === pestana.valor;
            return (
              <button
                key={pestana.valor}
                type="button"
                onClick={() => setFiltroEstado(pestana.valor)}
                className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  activa
                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900"
                    : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-white/[.145] dark:bg-transparent dark:text-zinc-400"
                }`}
              >
                {pestana.label} {conteosPorEstado[pestana.valor]}
              </button>
            );
          })}
        </div>

        <div className="w-64">
          <div className="relative">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400"
            >
              <circle cx="11" cy="11" r="7" />
              <path strokeLinecap="round" d="m20 20-3.5-3.5" />
            </svg>
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por cliente o ID de pedido..."
              className="w-full rounded-full rounded-lg border border-zinc-300 bg-white dark:bg-zinc-900 py-2 pr-3 pl-9 text-sm text-zinc-900 outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:text-zinc-100 dark:focus:border-white"
            />
          </div>
        </div>
      </div>

      {cargando && <p className="text-sm text-zinc-600 dark:text-zinc-400">Cargando...</p>}
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      {!cargando && !error && (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-white/[.145] dark:bg-zinc-900">
          <div className="hidden grid-cols-[1.5rem_1fr_1fr_1fr_0.7fr_1fr_1fr] gap-6 bg-zinc-50 px-4 py-3 text-left text-xs font-medium text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400 sm:grid">
            <span></span>
            <span>Pedido</span>
            <span>Cliente</span>
            <span>Fecha</span>
            <span>Items</span>
            <span>Total</span>
            <span>Estado</span>
          </div>

          {pedidos.length === 0 && (
            <p className="border-t border-zinc-200 p-4 text-sm text-zinc-600 dark:border-white/[.145] dark:text-zinc-400">
              No hay pedidos todavía.
            </p>
          )}

          {pedidos.length > 0 && pedidosFiltrados.length === 0 && (
            <p className="border-t border-zinc-200 p-4 text-sm text-zinc-600 dark:border-white/[.145] dark:text-zinc-400">
              Ningún pedido coincide con el filtro.
            </p>
          )}

          {pedidosPagina.map((p) => (
            <PedidoRow key={p.id} pedido={p} />
          ))}

          {pedidosFiltrados.length > 0 && (
            <div className="flex items-center justify-between border-t border-zinc-200 px-4 py-3 text-xs text-zinc-600 dark:border-white/[.145] dark:text-zinc-400">
              <span>
                {(paginaSegura - 1) * POR_PAGINA + 1}-
                {Math.min(paginaSegura * POR_PAGINA, pedidosFiltrados.length)} de{" "}
                {pedidosFiltrados.length}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPagina((p) => Math.max(1, p - 1))}
                  disabled={paginaSegura === 1}
                  className="font-semibold hover:opacity-70 disabled:opacity-30"
                >
                  ← Anterior
                </button>
                <span>
                  Página {paginaSegura} de {totalPaginas}
                </span>
                <button
                  type="button"
                  onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                  disabled={paginaSegura === totalPaginas}
                  className="font-semibold hover:opacity-70 disabled:opacity-30"
                >
                  Siguiente →
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
