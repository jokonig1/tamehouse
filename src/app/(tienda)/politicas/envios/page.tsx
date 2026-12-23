import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Política de envíos",
};

export default function Page() {
  return (
    <div className="min-h-[calc(100vh-5rem)] bg-negro text-hueso">
      <div className="mx-auto w-full max-w-3xl px-6 py-16">
        <h1 className="titulo text-4xl sm:text-6xl">
          Política de envíos
        </h1>

        <div className="mt-8 flex max-w-[68ch] flex-col gap-10 text-base leading-relaxed text-hueso/85">
          <p>
            Hacemos envíos a todo Chile a través de{" "}
            <strong className="text-hueso">Chilexpress</strong>. Puedes elegir entre despacho a
            domicilio o retiro en una sucursal Chilexpress cercana a ti.
          </p>

          <div>
            <h2 className="text-xl font-bold text-hueso">Costo del envío</h2>
            <p className="mt-3">
              El costo se calcula en el checkout según tu región, comuna y la opción de envío que
              elijas. No cobramos ningún monto adicional fuera de lo que cotiza Chilexpress —
              vas a ver el valor exacto antes de pagar.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-hueso">Tiempo de entrega</h2>
            <p className="mt-3">
              El tiempo estimado depende de tu comuna de destino y se muestra junto con el costo
              al cotizar en el checkout. Puede variar en fechas con alta demanda (por ejemplo,
              antes de un show o lanzamiento).
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-hueso">Seguimiento de tu pedido</h2>
            <p className="mt-3">
              Una vez que despachamos tu pedido, te asignamos un número de seguimiento que puedes
              revisar en cualquier momento desde{" "}
              <Link href="/mi-cuenta/pedidos" className="underline hover:opacity-70">
                Mi cuenta → Mis pedidos
              </Link>
              .
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-hueso">¿Tienes dudas sobre tu envío?</h2>
            <p className="mt-3">
              Escríbenos a{" "}
              <a href="mailto:Ventastamehouse@gmail.com" className="underline hover:opacity-70">
                Ventastamehouse@gmail.com
              </a>{" "}
              con tu número de pedido y te ayudamos.
            </p>
          </div>
        </div>

        <Link
          href="/"
          className="mt-10 inline-block text-sm font-medium underline hover:opacity-70"
        >
          Volver a la tienda
        </Link>
      </div>
    </div>
  );
}
