import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

// Elimina la cuenta del cliente que tiene la sesión iniciada (derecho de
// supresión, Ley 21.719 / ISO 27701).
//
// - Pide la contraseña de nuevo, para que alguien con un computador
//   ajeno abierto no pueda borrar la cuenta.
// - No se puede mientras haya un pedido en curso (pago pendiente,
//   pagado, en preparación o despachado).
// - Los pedidos NO se borran: la ley exige guardarlos para respaldar las
//   ventas y atender garantías (lo dice la política de privacidad). Se
//   desligan de la cuenta (cliente_id = null) y se borra la cuenta, el
//   perfil, las cotizaciones y los intentos de login.
const ESTADOS_EN_CURSO = ["pendiente_pago", "pagado", "preparando", "despachado"];

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }
  const { password } = (body ?? {}) as { password?: unknown };
  if (typeof password !== "string" || !password || password.length > 72) {
    return NextResponse.json({ error: "Ingresa tu contraseña." }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !user.email) {
    return NextResponse.json({ error: "Inicia sesión para eliminar tu cuenta." }, { status: 401 });
  }

  // Verifica la contraseña con un cliente aparte, sin tocar las cookies
  // de la sesión actual.
  const verificador = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
  const { error: errorPassword } = await verificador.auth.signInWithPassword({
    email: user.email,
    password,
  });
  if (errorPassword) {
    return NextResponse.json({ error: "La contraseña no es correcta." }, { status: 401 });
  }
  await verificador.auth.signOut();

  const admin = getSupabaseAdmin();

  // Una cuenta de administrador no se borra desde aquí, para no dejar la
  // tienda sin acceso al panel por error.
  const { data: perfil } = await admin.from("perfiles").select("rol").eq("id", user.id).maybeSingle();
  if (perfil?.rol === "admin") {
    return NextResponse.json(
      { error: "Las cuentas de administrador no se pueden eliminar desde aquí." },
      { status: 403 }
    );
  }

  const { count, error: errorConteo } = await admin
    .from("pedidos")
    .select("id", { count: "exact", head: true })
    .eq("cliente_id", user.id)
    .in("estado", ESTADOS_EN_CURSO);
  if (errorConteo) {
    console.error("Eliminar cuenta: no se pudieron revisar los pedidos.", errorConteo.code);
    return NextResponse.json({ error: "No pudimos eliminar tu cuenta. Intenta de nuevo." }, { status: 500 });
  }
  if ((count ?? 0) > 0) {
    return NextResponse.json(
      {
        error:
          "Tienes un pedido en curso. Podrás eliminar tu cuenta cuando lo recibas o, si es urgente, escríbenos.",
      },
      { status: 409 }
    );
  }

  const { error: errorPedidos } = await admin
    .from("pedidos")
    .update({ cliente_id: null })
    .eq("cliente_id", user.id);
  if (errorPedidos) {
    console.error("Eliminar cuenta: no se pudieron desligar los pedidos.", errorPedidos.code);
    return NextResponse.json({ error: "No pudimos eliminar tu cuenta. Intenta de nuevo." }, { status: 500 });
  }

  await admin.from("intentos_login").delete().eq("email", user.email.toLowerCase());

  // Borra la cuenta; perfil, cotizaciones e intentos de códigos se borran
  // en cascada (on delete cascade).
  const { error: errorBorrado } = await admin.auth.admin.deleteUser(user.id);
  if (errorBorrado) {
    console.error("Eliminar cuenta: falló el borrado del usuario.", errorBorrado.status);
    return NextResponse.json({ error: "No pudimos eliminar tu cuenta. Intenta de nuevo." }, { status: 500 });
  }

  await supabase.auth.signOut();
  return NextResponse.json({ ok: true });
}
