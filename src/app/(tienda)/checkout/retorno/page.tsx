import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { procesarConfirmacionPedido } from "@/lib/pedidos";

function Mensaje({
  titulo,
  texto,
  enlaceHref,
  enlaceLabel,
}: {
  titulo: string;
  texto: string;
  enlaceHref: string;
  enlaceLabel: string;
}) {
  return (
    <div className="flex min-h-[calc(100vh-5rem)] flex-col items-center justify-center gap-4 bg-white px-6 text-center text-black">
      <p className="text-lg font-semibold">{titulo}</p>
      <p className="max-w-sm text-sm text-black/60">{texto}</p>
      <Link href={enlaceHref} className="text-sm font-medium underline hover:opacity-70">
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
      console.error("Error confirmando el pago al volver de Getnet:", err);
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
        titulo="¡Pago confirmado!"
        texto="Tu pedido quedó pagado y ya estamos preparándolo."
        enlaceHref="/mi-cuenta/pedidos"
        enlaceLabel="Ver mis pedidos"
      />
    );
  }

  if (estado === "fallido") {
    return (
      <Mensaje
        titulo="El pago no se pudo completar"
        texto="Getnet rechazó el pago o quedó sin confirmar. No se te cobró nada y el stock quedó liberado -- puedes volver a intentarlo agregando tus productos de nuevo."
        enlaceHref="/"
        enlaceLabel="Volver a la tienda"
      />
    );
  }

  return (
    <Mensaje
      titulo="Estamos confirmando tu pago"
      texto="Todavía no tenemos una respuesta definitiva de Getnet. Te avisaremos por correo apenas se confirme; puedes revisar el estado más tarde en Mis pedidos."
      enlaceHref="/mi-cuenta/pedidos"
      enlaceLabel="Ver mis pedidos"
    />
  );
}
