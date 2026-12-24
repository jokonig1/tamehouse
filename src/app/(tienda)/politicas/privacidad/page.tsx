import type { Metadata } from "next";
import Link from "next/link";
import { EMPRESA, identificacionEmpresa } from "@/lib/empresa";

export const metadata: Metadata = {
  title: "Política de privacidad",
};

// Pensada para la Ley 21.719 de Protección de Datos Personales (que
// reemplaza a la Ley 19.628): responsable, finalidades y bases legales,
// conservación, derechos, transferencias internacionales y reclamo ante
// la Agencia. Revisar con un abogado antes de cambiar el contenido, y
// mantenerla al día si se agregan proveedores, analítica o newsletter.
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
          Política de privacidad
        </h1>

        <div className="mt-8 flex max-w-[68ch] flex-col gap-10 text-base leading-relaxed text-hueso/85">
          <p>
            En Tamehouse respetamos tu privacidad. Acá te contamos qué datos personales tratamos,
            para qué, con quién los compartimos, cuánto tiempo los guardamos y cómo puedes ejercer
            tus derechos, de acuerdo con la legislación chilena de protección de datos personales.
          </p>

          <div>
            <h2 className="text-xl font-bold text-hueso">¿Quién es responsable de tus datos?</h2>
            <p className="mt-3">
              El responsable del tratamiento de tus datos es {identificacionEmpresa()}, que opera
              la tienda Tamehouse. Para cualquier consulta sobre tus datos puedes escribirnos a{" "}
              {correo}.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-hueso">¿Qué datos recopilamos?</h2>
            <ul className="mt-3 flex flex-col gap-1.5">
              <li>• Datos de tu cuenta: nombre, correo electrónico, teléfono y contraseña (cifrada).</li>
              <li>
                • Datos de despacho: dirección, comuna, región, la sucursal elegida si retiras en
                sucursal, y los datos de contacto del destinatario.
              </li>
              <li>• Historial de tus pedidos, productos comprados y estado de los pagos y envíos.</li>
              <li>
                • Datos técnicos de seguridad: la dirección IP y el correo de los intentos fallidos
                de inicio de sesión, para evitar accesos no autorizados.
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-bold text-hueso">Datos de pago</h2>
            <p className="mt-3">
              <strong className="text-hueso">Nunca almacenamos los datos de tu tarjeta.</strong>{" "}
              El pago se procesa directamente a través de Getnet, nuestro proveedor de pagos; no
              tenemos acceso ni guardamos el número de tarjeta, CVV u otra información sensible
              de pago. Solo recibimos el resultado del pago (aprobado o rechazado) y su
              referencia.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-hueso">
              ¿Para qué usamos tus datos y con qué base legal?
            </h2>
            <ul className="mt-3 flex flex-col gap-1.5">
              <li>
                • <strong className="text-hueso">Procesar, cobrar y despachar tus pedidos</strong>,
                y darte acceso a tu cuenta e historial. Base legal: la ejecución del contrato de
                compraventa que celebras con nosotros.
              </li>
              <li>
                • <strong className="text-hueso">Cumplir obligaciones legales</strong>, como las
                tributarias y las de protección al consumidor (garantías, retracto, reclamos).
                Base legal: el cumplimiento de una obligación legal.
              </li>
              <li>
                • <strong className="text-hueso">Proteger tu cuenta y la tienda</strong> frente a
                accesos no autorizados y fraudes. Base legal: nuestro interés legítimo en la
                seguridad del sitio.
              </li>
              <li>
                • <strong className="text-hueso">Responder tus consultas</strong> y solicitudes.
                Base legal: tu solicitud y nuestro interés legítimo en atenderla.
              </li>
            </ul>
            <p className="mt-3">
              No enviamos publicidad por correo. Si algún día lo hacemos, será solo con tu
              consentimiento expreso, que podrás retirar en cualquier momento.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-hueso">¿Con quién compartimos tus datos?</h2>
            <p className="mt-3">
              Solo con los proveedores que necesitamos para operar la tienda, y únicamente para
              esos fines:{" "}
              <strong className="text-hueso">Getnet</strong> (procesamiento de pagos),{" "}
              <strong className="text-hueso">Chilexpress</strong> (envío de tus pedidos),{" "}
              <strong className="text-hueso">Envia.com</strong> (plataforma con la que cotizamos y
              generamos tus envíos con Chilexpress),{" "}
              <strong className="text-hueso">Supabase</strong> (base de datos y autenticación),{" "}
              <strong className="text-hueso">Brevo</strong> (envío de los correos de tus pedidos),{" "}
              <strong className="text-hueso">Netlify</strong> (alojamiento del sitio) y{" "}
              <strong className="text-hueso">OpenStreetMap</strong> (solo si apretas &ldquo;Ver mi
              dirección en el mapa&rdquo; en el checkout: tu dirección se consulta en su servicio
              para mostrarte el mapa). No vendemos
              tus datos ni los compartimos con terceros para fines publicitarios. También podemos
              entregarlos a autoridades cuando la ley nos obligue.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-hueso">Transferencias fuera de Chile</h2>
            <p className="mt-3">
              Algunos de estos proveedores (por ejemplo, los servicios de base de datos,
              alojamiento y envíos) pueden almacenar o procesar tus datos en servidores ubicados
              fuera de Chile. Elegimos proveedores que aplican medidas de seguridad adecuadas y
              solo los usamos para los fines descritos en esta política.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-hueso">¿Cuánto tiempo guardamos tus datos?</h2>
            <ul className="mt-3 flex flex-col gap-1.5">
              <li>• Los datos de tu cuenta, mientras la mantengas activa.</li>
              <li>
                • Los datos de tus pedidos, el tiempo que exige la ley para respaldar las ventas
                (incluidas las obligaciones tributarias) y atender garantías o reclamos. Si
                eliminas tu cuenta, los conservamos solo para esos fines.
              </li>
              <li>• Los registros de intentos fallidos de inicio de sesión, por 3 días.</li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-bold text-hueso">¿Cómo protegemos tus datos?</h2>
            <p className="mt-3">
              El sitio funciona solo con conexión cifrada (HTTPS), las contraseñas se guardan
              cifradas, el acceso a la base de datos está restringido para que cada cliente vea
              solo su información, y limitamos los intentos de inicio de sesión.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-hueso">Cookies</h2>
            <p className="mt-3">
              Usamos solo las cookies necesarias para que la tienda funcione: las que mantienen
              tu sesión iniciada mientras navegas y compras. El carrito se guarda en tu propio
              navegador. No usamos cookies de publicidad, de seguimiento ni de analítica, y no
              compartimos información de tu navegación con terceros. Si borras las cookies de
              tu navegador, solo tendrás que volver a iniciar sesión.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-hueso">Menores de edad</h2>
            <p className="mt-3">
              La tienda está dirigida a mayores de 18 años. Si eres menor de edad, necesitas la
              autorización de tu padre, madre o tutor legal para crear una cuenta y comprar. Si
              crees que un menor nos entregó sus datos sin esa autorización, escríbenos y los
              eliminaremos.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-hueso">Tus derechos</h2>
            <p className="mt-3">Respecto de tus datos personales, tienes derecho a:</p>
            <ul className="mt-3 flex flex-col gap-1.5">
              <li>• <strong className="text-hueso">Acceso</strong>: saber qué datos tuyos tenemos y cómo los usamos.</li>
              <li>• <strong className="text-hueso">Rectificación</strong>: corregir datos inexactos o incompletos.</li>
              <li>• <strong className="text-hueso">Supresión</strong>: pedir que eliminemos tus datos y tu cuenta.</li>
              <li>• <strong className="text-hueso">Oposición</strong>: oponerte a ciertos usos de tus datos.</li>
              <li>• <strong className="text-hueso">Portabilidad</strong>: recibir tus datos en un formato que puedas llevar a otro servicio.</li>
              <li>• <strong className="text-hueso">Bloqueo</strong>: pedir que suspendamos temporalmente el uso de tus datos.</li>
            </ul>
            <p className="mt-3">
              Desde{" "}
              <Link href="/mi-cuenta" className="underline hover:opacity-70">
                Mi cuenta
              </Link>{" "}
              puedes actualizar tus datos de contacto, descargar una copia de tus datos y eliminar tu
              cuenta. Para ejercer cualquiera de los otros derechos, escríbenos a {correo} desde el
              correo de tu cuenta, indicando qué derecho quieres ejercer. Te responderemos dentro
              de los plazos que establece la ley. Ejercer estos derechos es gratuito.
            </p>
            <p className="mt-3">
              Si consideras que no atendimos bien tu solicitud, puedes reclamar ante la Agencia
              de Protección de Datos Personales.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-hueso">Cambios a esta política</h2>
            <p className="mt-3">
              Si cambiamos esta política, publicaremos la nueva versión en esta página. Si el
              cambio es importante, te avisaremos antes de que empiece a regir.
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
