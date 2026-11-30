import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Cliente de Supabase para Route Handlers y Server Components, que
// lee la sesión desde las cookies de la request (igual que el
// middleware en src/proxy.ts, pero sin estar atado a NextRequest).
// Se usa solo para saber quién es el usuario logueado -- las
// escrituras sensibles (confirmar/fallar un pago) van siempre por
// getSupabaseAdmin(), no por este cliente.
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Llamado desde un Server Component -- ahí las cookies no se
            // pueden escribir. Se ignora: no afecta poder leer la sesión.
          }
        },
      },
    }
  );
}
