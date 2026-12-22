import { createBrowserClient } from '@supabase/ssr'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// Usa cookies (no localStorage) para guardar la sesion, para que el
// middleware pueda leerla en el servidor y proteger rutas como /admin.
//
// appendPkceFlowIdToRedirects: cada link de correo (confirmar cuenta o
// recuperar contraseña) lleva el identificador de su propio intento. Sin
// esto, apretar "Crear cuenta" dos veces borraba la clave del primer
// intento, y su link confirmaba la cuenta pero no iniciaba la sesión.
export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey, {
  auth: { experimental: { appendPkceFlowIdToRedirects: true } },
})