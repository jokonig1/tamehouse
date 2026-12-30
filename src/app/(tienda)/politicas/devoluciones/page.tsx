import type { Metadata } from "next";
import Link from "next/link";
import { EMPRESA } from "@/lib/empresa";

// Sucursal donde se reciben las devoluciones. Es la única dirección de
// Aerstame que se publica: no tiene dirección comercial y su domicilio
// particular NO debe aparecer en el sitio.
const SUCURSAL_DEVOLUCIONES = "Av. Del Canal 19999, local 1, Pudahuel, Región Metropolitana";

export const metadata: Metadata = {
  title: "Cambios y devoluciones",
};

// Basada en la Ley 19.496 del Consumidor (modificada por la Ley 21.398
// "Pro Consumidor"): derecho a retracto de 10 días en compras a
// distancia y garantía legal de 6 meses. Revisar con un abogado antes de
// cambiar plazos o condiciones.
export default function Page() {
  const correo = (
    <a href={`mailto:${EMPRESA.email}`} className="underline hover:opacity-70">
      {EMPRESA.email}
    </a>
  );

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-negro text-hueso">
      <div className="mx-auto w-full max-w-3xl px-6 py-16">
        <h1 className="titulo text-4xl sm:text-6xl">
          Política de devoluciones
        </h1>

        <div className="mt-8 flex max-w-[68ch] flex-col gap-10 text-base leading-relaxed text-hueso/85">
          <p>
            En Tamehouse queremos que estés conforme con tu compra. Como compraste por internet,
            tienes dos derechos distintos que te da la{" "}
            <strong className="text-hueso">Ley N.º 19.496 de Protección de los Derechos de los
            Consumidores</strong>: el derecho a retracto y la garantía legal.
          </p>

          <div>
            <h2 className="text-xl font-bold text-hueso">
              Derecho a retracto: 10 días para arrepentirte
            </h2>
            <p className="mt-3">
              Puedes arrepentirte de tu compra{" "}
              <strong className="text-hueso">sin dar ningún motivo</strong> dentro de los{" "}
              <strong className="text-hueso">10 días corridos desde que recibes el pedido</strong>
              . Esto incluye, por ejemplo, que no te haya quedado bien la talla o que el producto
              no sea lo que esperabas.
            </p>
            <ul className="mt-3 flex flex-col gap-1.5">
              <li>• El producto debe estar sin uso y en buen estado, idealmente con sus etiquetas.</li>
              <li>
                • Te devolvemos lo que pagaste al mismo medio de pago, una vez que recibamos el
                producto.
              </li>
              <li>• El costo del envío de vuelta es de tu cargo.</li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-bold text-hueso">
              Garantía legal: 6 meses si el producto tiene una falla
            </h2>
            <p className="mt-3">
              Si el producto tiene una falla o un defecto, tienes{" "}
              <strong className="text-hueso">6 meses desde que lo recibiste</strong> para
              elegir entre:
            </p>
            <ul className="mt-3 flex flex-col gap-1.5">
              <li>• El cambio por el mismo producto (sujeto a disponibilidad).</li>
              <li>• La reparación del producto, cuando sea posible.</li>
              <li>• La devolución de lo que pagaste.</li>
            </ul>
            <p className="mt-3">La garantía legal cubre, entre otros casos:</p>
            <ul className="mt-3 flex flex-col gap-1.5">
              <li>• Fallas de fabricación (costuras, estampado, materiales, etc.).</li>
              <li>• Productos que llegaron dañados durante el envío.</li>
              <li>• Errores nuestros, como enviarte un producto o talla distinta a la que compraste.</li>
            </ul>
            <p className="mt-3">
              En estos casos, el envío de vuelta lo cubrimos nosotros.
            </p>
            <p className="mt-3">
              La garantía legal no cubre el desgaste normal por uso ni los daños causados por mal
              uso o lavado inadecuado.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-hueso">¿Cómo lo solicito?</h2>
            <p className="mt-3">
              Escríbenos a {correo} con tu número de pedido, el producto y si quieres ejercer el
              retracto o la garantía legal (en ese caso, agrega fotos de la falla). Te
              responderemos con los pasos para enviarnos el producto.
            </p>
            <p className="mt-3">
              Los productos se devuelven por Chilexpress a la{" "}
              <strong className="text-hueso">
                sucursal Chilexpress de {SUCURSAL_DEVOLUCIONES}
              </strong>
              , a nombre de {EMPRESA.razonSocial}, para retiro en sucursal. Espera nuestra
              respuesta antes de enviarlo.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-hueso">¿Y si no quedo conforme?</h2>
            <p className="mt-3">
              Si no logramos resolver tu caso, puedes presentar un reclamo ante el{" "}
              <a
                href="https://www.sernac.cl"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:opacity-70"
              >
                SERNAC
              </a>
              .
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
