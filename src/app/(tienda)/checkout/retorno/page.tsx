import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { procesarConfirmacionPedido } from "@/lib/pedidos";
import { registrarError } from "@/lib/registro";

export const metadata: Metadata = {
  title: "Estado del pago",
};

type TipoMensaje = "exito" | "error" | "pendiente";

// Ícono grande en un círculo de color, según cómo terminó el pago.
function IconoEstado({ tipo }: { tipo: TipoMensaje }) {
  const estilos: Record<TipoMensaje, string> = {
    exito: "bg-green-100 text-green-600",
    error: "bg-red-100 text-red-600",
    pendiente: "bg-amber-100 text-amber-600",
  };
  return (
    <div
      className={`flex h-24 w-24 items-center justify-center rounded-full ${estilos[tipo]}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-12 w-12"
      >
        {tipo === "exito" && <path d="M5 12.5l4.5 4.5L19 7.5" />}
        {tipo === "error" && <path d="M7 7l10 10M17 7L7 17" />}
        {tipo === "pendiente" && (
          <>
            <circle cx="12" cy="12" r="8" />
            <path d="M12 8v4.5l3 1.5" />
          </>
        )}
      </svg>
    </div>
  );
}

function Mensaje({
  titulo,
  texto,
  enlaceHref,
  enlaceLabel,
  tipo,
  nota,
}: {
  titulo: string;
  texto: string;
  enlaceHref: string;
  enlaceLabel: string;
  tipo?: TipoMensaje;
  nota?: ReactNode;
}) {
  return (
    <div className="flex min-h-[calc(100vh-5rem)] flex-col items-center justify-center gap-5 bg-white px-6 text-center text-black">
      {tipo && <IconoEstado tipo={tipo} />}
      <h1 className="text-2xl font-bold">{titulo}</h1>
      <p className="max-w-sm text-sm text-black/60">{texto}</p>
      {nota && <p className="max-w-sm text-xs text-black/50">{nota}</p>}
      <Link
        href={enlaceHref}
        className="mt-2 flex h-12 items-center justify-center rounded-md bg-black px-8 text-sm font-semibold uppercase tracking-widest text-white transition-colors hover:bg-black/80"
      >
        {enlaceLabel}
      </Link>
    </div>
  );
}

// Getnet redirige aquí después del pago. Este retorno nunca se trata
// como prueba de pago por sí solo -- si el pedido sigue
// "pendiente_pago", se vuelve a consultar el estado real directo en
// Getnet (procesarConfirmacionPedido) antes de decidir qué mostrar.
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ pedido?: string }>;
}) {
  const { pedido: pedidoId } = await searchParams;

  if (!pedidoId) {
    return (
      <Mensaje
        titulo="Pedido no encontrado"
        texto="No encontramos el pedido que buscas."
        enlaceHref="/"
        enlaceLabel="Ir a la tienda"
      />
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const admin = getSupabaseAdmin();
  const { data: pedidoInicial } = await admin
    .from("pedidos")
    .select("id, cliente_id, estado")
    .eq("id", pedidoId)
    .single();

  if (!user || !pedidoInicial || pedidoInicial.cliente_id !== user.id) {
    return (
      <Mensaje
        titulo="Pedido no encontrado"
        texto="No encontramos ese pedido asociado a tu cuenta."
        enlaceHref="/"
        enlaceLabel="Ir a la tienda"
      />
    );
  }

  if (pedidoInicial.estado === "pendiente_pago") {
    try {
      await procesarConfirmacionPedido(pedidoId);
    } catch (err) {
      // Se muestra el estado que tenga el pedido (seguirá pendiente) y
      // el error queda en el log del servidor; el webhook o la limpieza
      // automática lo vuelven a intentar.
      registrarError("Error confirmando el pago al volver de Getnet", err);
    }
  }

  const { data: pedido } = await admin
    .from("pedidos")
    .select("id, estado")
    .eq("id", pedidoId)
    .single();

  const estado = pedido?.estado ?? pedidoInicial.estado;

  if (estado === "pagado") {
    return (
      <Mensaje
        tipo="exito"
        titulo="¡Pago confirmado!"
        texto="Tu pedido quedó pagado y ya estamos preparándolo."
        nota={
          <>
            Tienes 10 días desde que recibes tu pedido para arrepentirte de la compra y 6 meses de
            garantía legal si un producto viene con fallas. Más detalles en la{" "}
            <Link href="/politicas/devoluciones" className="underline hover:opacity-70">
              política de cambios y devoluciones
            </Link>
            .
          </>
        }
        enlaceHref="/mi-cuenta/pedidos"
        enlaceLabel="Ver mis pedidos"
      />
    );
  }

  if (estado === "fallido") {
    return (
      <Mensaje
        tipo="error"
        titulo="El pago no se pudo completar"
        texto="Getnet rechazó el pago o quedó sin confirmar. No se te cobró nada y el stock quedó liberado -- puedes volver a intentarlo agregando tus productos de nuevo."
        enlaceHref="/"
        enlaceLabel="Volver a la tienda"
      />
    );
  }

  return (
    <Mensaje
      tipo="pendiente"
      titulo="Estamos confirmando tu pago"
      texto="Todavía no tenemos una respuesta definitiva de Getnet. Te avisaremos por correo apenas se confirme; puedes revisar el estado más tarde en Mis pedidos."
      enlaceHref="/mi-cuenta/pedidos"
      enlaceLabel="Ver mis pedidos"
    />
  );
}
