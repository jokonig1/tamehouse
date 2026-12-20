import type { Metadata } from "next";
import Link from "next/link";
import { EMPRESA, identificacionEmpresa } from "@/lib/empresa";

export const metadata: Metadata = {
  title: "Términos del servicio",
};

export default function Page() {
  return (
    <div className="min-h-[calc(100vh-5rem)] bg-black text-white">
      <div className="mx-auto w-full max-w-3xl px-6 py-16">
        <span className="text-xs font-medium tracking-[0.3em] text-green-500 uppercase">
          Políticas
        </span>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight uppercase sm:text-5xl">
          Términos del servicio
        </h1>

        <div className="mt-8 flex flex-col gap-8 text-sm leading-relaxed text-white/75">
          <p>
            Tamehouse es operado por{" "}
            <strong className="text-white">{identificacionEmpresa()}</strong>. Al
            usar Tamehouse y comprar en esta tienda, aceptas los siguientes términos. Te
            recomendamos leerlos junto con nuestra{" "}
            <Link href="/politicas/devoluciones" className="underline hover:opacity-70">
              política de devoluciones
            </Link>
            ,{" "}
            <Link href="/politicas/envios" className="underline hover:opacity-70">
              política de envíos
            </Link>{" "}
            y{" "}
            <Link href="/politicas/privacidad" className="underline hover:opacity-70">
              política de privacidad
            </Link>
            .
          </p>

          <div>
            <h2 className="text-base font-semibold text-white">Quién vende</h2>
            <p className="mt-3">
              El vendedor es {identificacionEmpresa()}. Puedes contactarnos por cualquier
              consulta, reclamo o solicitud en{" "}
              <a href={`mailto:${EMPRESA.email}`} className="underline hover:opacity-70">
                {EMPRESA.email}
              </a>
              .
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-white">Edad para comprar</h2>
            <p className="mt-3">
              Para crear una cuenta y comprar debes ser mayor de 18 años, o contar con la
              autorización de tu padre, madre o tutor legal.
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-white">Tu cuenta</h2>
            <p className="mt-3">
              Eres responsable de mantener tu contraseña segura y de la actividad que ocurra en
              tu cuenta. Si notas un uso no autorizado, avísanos de inmediato a{" "}
              <a href={`mailto:${EMPRESA.email}`} className="underline hover:opacity-70">
                {EMPRESA.email}
              </a>
              .
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-white">Precios y disponibilidad</h2>
            <p className="mt-3">
              Los precios se muestran en pesos chilenos (CLP) e incluyen IVA. Podemos actualizar
              precios y stock sin previo aviso; el precio válido es el que se muestra al momento
              de confirmar tu compra. Si un producto se agota después de que hiciste el pedido,
              te contactaremos para ofrecerte un cambio o la devolución de tu dinero.
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-white">Cómo se hace una compra</h2>
            <ul className="mt-3 flex flex-col gap-1.5">
              <li>• Agregas los productos al carrito y eliges talla y cantidad.</li>
              <li>
                • En el checkout ingresas tus datos y el destino. Antes de pagar ves el costo y el
                plazo estimado del envío, y el total de la compra.
              </li>
              <li>• Pagas a través de Getnet.</li>
              <li>
                • Cuando el pago se confirma, puedes revisar tu pedido y su estado en Mi cuenta →
                Mis pedidos.
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-base font-semibold text-white">Pago</h2>
            <p className="mt-3">
              Los pagos se procesan de forma segura a través de Getnet. No almacenamos datos de
              tu tarjeta en ningún momento.
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-white">Retracto y garantía legal</h2>
            <p className="mt-3">
              Tienes derecho a retracto dentro de 10 días desde que recibes tu pedido y a la
              garantía legal de 6 meses si el producto tiene una falla. Los detalles están en
              nuestra{" "}
              <Link href="/politicas/devoluciones" className="underline hover:opacity-70">
                política de devoluciones
              </Link>
              .
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-white">Propiedad intelectual</h2>
            <p className="mt-3">
              El nombre Tamehouse, los diseños, logos e imágenes de este sitio son propiedad del
              artista y no pueden reproducirse ni usarse comercialmente sin autorización.
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-white">Cambios a estos términos</h2>
            <p className="mt-3">
              Podemos actualizar estos términos en cualquier momento. Los cambios rigen desde que
              se publican en esta página y no afectan las compras que ya hiciste.
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-white">Ley aplicable</h2>
            <p className="mt-3">
              Estos términos se rigen por las leyes de Chile, incluyendo la Ley N.º 19.496 sobre
              Protección de los Derechos de los Consumidores.
            </p>
          </div>
        </div>

        <Link
          href="/"
          className="mt-10 inline-block text-sm font-medium underline hover:opacity-70"
        >
          ← Volver a la tienda
        </Link>
      </div>
    </div>
  );
}
