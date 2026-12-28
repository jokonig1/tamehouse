"use client";

import Image from "next/image";
import { urlMiniatura } from "@/lib/miniatura";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { vieneDeConfirmarCorreo } from "@/lib/volver";
import { useCart, useRevisionCarrito } from "@/lib/cart";
import AvisosCarrito from "@/components/AvisosCarrito";
import { supabase } from "@/lib/supabase";
import { REGIONES_CHILE } from "@/lib/shipping/comunas";
import MapaDireccion from "@/components/MapaDireccion";

// Opción de envío cotizada en el servidor (/api/envios/cotizar). El id
// es el de la cotización guardada: el pedido se crea con ese id y el
// precio lo toma la base de datos, no este componente.
type OpcionEnvio = {
  id: string;
  courier: string;
  servicio: string;
  descripcion: string;
  precio: number;
  plazo: string | null;
};

// Sucursal Chilexpress donde el cliente puede retirar (/api/envios/sucursales).
type Sucursal = {
  codigo: string;
  nombre: string;
  direccion: string;
};

type Modalidad = "domicilio" | "sucursal";

const NOMBRE_COURIER: Record<string, string> = {
  chilexpress: "Chilexpress",
};

function nombreOpcion(o: OpcionEnvio) {
  const courier = NOMBRE_COURIER[o.courier] ?? o.courier;
  return `${courier} · ${o.descripcion}`;
}

const formatoPrecio = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
});


const inputClass =
  "campo";


export default function Page() {
  const { items, subtotal, clearCart } = useCart();
  // Al abrir el checkout se corrigen precios y stock con los de la base,
  // para que el pedido no se rechace por una oferta que ya terminó.
  const avisosCarrito = useRevisionCarrito();

  // Cotizar el envío y pagar requieren sesión: se avisa arriba, antes
  // de que la persona llene toda la dirección. null = todavía revisando.
  const [sesionIniciada, setSesionIniciada] = useState<boolean | null>(null);
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setSesionIniciada(!!data.user));
  }, []);

  const [region, setRegion] = useState("");
  const [comuna, setComuna] = useState("");
  const [calleEnvio, setCalleEnvio] = useState("");
  const [numeroEnvio, setNumeroEnvio] = useState("");
  // La dirección de despacho se confirma en el mapa antes de pagar. Se
  // guarda qué dirección se confirmó: si el cliente la cambia, deja de
  // estar confirmada sola.
  const claveDireccion = `${calleEnvio.trim()}|${numeroEnvio.trim()}|${comuna}`;
  const [direccionConfirmadaPara, setDireccionConfirmadaPara] = useState<string | null>(null);
  const direccionConfirmada = direccionConfirmadaPara === claveDireccion;
  const confirmarDireccion = useCallback(
    () => setDireccionConfirmadaPara(claveDireccion),
    [claveDireccion]
  );
  const comunas = REGIONES_CHILE.find((r) => r.codigo === region)?.comunas ?? [];

  // Despacho a domicilio o retiro en una sucursal Chilexpress.
  const [modalidad, setModalidad] = useState<Modalidad>("domicilio");
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [sucursalCodigo, setSucursalCodigo] = useState("");
  const [cargandoSucursales, setCargandoSucursales] = useState(false);
  const [errorSucursales, setErrorSucursales] = useState<string | null>(null);

  // "Retiro en sucursal" solo se ofrece si hay al menos una sucursal
  // activa cargada en sucursales_chilexpress (lectura pública por RLS).
  // Mientras se revisa, o si la tabla está vacía, solo hay domicilio.
  const [hayRetiro, setHayRetiro] = useState(false);
  useEffect(() => {
    supabase
      .from("sucursales_chilexpress")
      .select("id", { count: "exact", head: true })
      .eq("activa", true)
      .then(({ count, error }) => setHayRetiro(!error && (count ?? 0) > 0));
  }, []);

  // Al elegir retiro en sucursal, se cargan las sucursales de la comuna.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- al cambiar comuna o modalidad la sucursal elegida ya no vale
    setSucursalCodigo("");
    if (modalidad !== "sucursal" || !region || !comuna) {
      setSucursales([]);
      setErrorSucursales(null);
      return;
    }

    let cancelado = false;
    setCargandoSucursales(true);
    setErrorSucursales(null);
    fetch("/api/envios/sucursales", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ regionCode: region, comuna }),
    })
      .then(async (res) => {
        const datos = await res.json();
        if (!res.ok) throw new Error(datos.error ?? "No se pudieron cargar las sucursales.");
        if (cancelado) return;
        const lista: Sucursal[] = datos.sucursales ?? [];
        setSucursales(lista);
        if (lista.length === 0) {
          setErrorSucursales("No hay sucursales Chilexpress para retiro en esta comuna. Elige despacho a domicilio.");
        }
      })
      .catch((err) => {
        if (!cancelado) {
          setSucursales([]);
          setErrorSucursales(err instanceof Error ? err.message : "No se pudieron cargar las sucursales.");
        }
      })
      .finally(() => {
        if (!cancelado) setCargandoSucursales(false);
      });

    return () => {
      cancelado = true;
    };
  }, [modalidad, region, comuna]);

  // Listo para cotizar: comuna elegida y, si es retiro, la sucursal.
  const destinoListo = !!region && !!comuna && (modalidad === "domicilio" || !!sucursalCodigo);

  const [opcionesEnvio, setOpcionesEnvio] = useState<OpcionEnvio[]>([]);
  const [opcionSeleccionada, setOpcionSeleccionada] = useState<string | null>(null);
  const [cargandoEnvio, setCargandoEnvio] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);

  // Clave estable del carrito: se vuelve a cotizar si cambian los
  // productos o las cantidades (cambian el peso del paquete).
  const claveCarrito = items.map((i) => `${i.id}:${i.cantidad}`).join(",");

  useEffect(() => {
    if (!destinoListo || !claveCarrito) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- limpia la cotización si falta la comuna
      setOpcionesEnvio([]);
      setOpcionSeleccionada(null);
      setErrorEnvio(null);
      return;
    }

    let cancelado = false;
    setCargandoEnvio(true);
    setErrorEnvio(null);
    fetch("/api/envios/cotizar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        regionCode: region,
        comuna,
        modalidad,
        sucursalCodigo: modalidad === "sucursal" ? sucursalCodigo : null,
        items: claveCarrito.split(",").map((par) => {
          const [varianteId, cantidad] = par.split(":");
          return { varianteId, cantidad: Number(cantidad) };
        }),
      }),
    })
      .then(async (res) => {
        const datos = await res.json();
        if (!res.ok) throw new Error(datos.error ?? "No se pudo cotizar el envío.");
        if (cancelado) return;
        setOpcionesEnvio(datos.opciones ?? []);
        setOpcionSeleccionada(datos.opciones?.[0]?.id ?? null);
      })
      .catch((err) => {
        if (!cancelado) setErrorEnvio(err instanceof Error ? err.message : "No se pudo cotizar el envío.");
      })
      .finally(() => {
        if (!cancelado) setCargandoEnvio(false);
      });

    return () => {
      cancelado = true;
    };
  }, [destinoListo, region, comuna, modalidad, sucursalCodigo, claveCarrito]);

  const opcionElegida = opcionesEnvio.find((o) => o.id === opcionSeleccionada) ?? null;
  const costoEnvio = opcionElegida?.precio ?? 0;

  const [codigoInput, setCodigoInput] = useState("");
  const [codigoAplicado, setCodigoAplicado] = useState<{ codigo: string; descuento: number } | null>(
    null
  );
  const [aplicandoCodigo, setAplicandoCodigo] = useState(false);
  const [errorCodigo, setErrorCodigo] = useState<string | null>(null);

  const descuento = codigoAplicado?.descuento ?? 0;
  const total = Math.max(0, subtotal - descuento) + costoEnvio;

  async function aplicarCodigo() {
    setErrorCodigo(null);
    if (!codigoInput.trim()) return;
    if (!sesionIniciada) {
      setErrorCodigo("Inicia sesión para usar un código de descuento.");
      return;
    }

    setAplicandoCodigo(true);
    const { data, error } = await supabase.rpc("validar_codigo_descuento", {
      p_codigo: codigoInput.trim(),
      p_subtotal: subtotal,
      p_tiene_oferta: items.some((item) => item.enOferta),
    });
    setAplicandoCodigo(false);

    const resultado = data?.[0];
    if (error || !resultado?.valido) {
      setErrorCodigo(resultado?.mensaje ?? error?.message ?? "No se pudo validar el código.");
      setCodigoAplicado(null);
      return;
    }

    setCodigoAplicado({ codigo: codigoInput.trim().toUpperCase(), descuento: resultado.descuento });
  }

  function quitarCodigo() {
    setCodigoAplicado(null);
    setCodigoInput("");
    setErrorCodigo(null);
  }

  const [nombre, setNombre] = useState("");
  const [apellidos, setApellidos] = useState("");
  const [email, setEmail] = useState("");
  const [telefono, setTelefono] = useState("");
  const [depto, setDepto] = useState("");

  const [creandoPedido, setCreandoPedido] = useState(false);
  const [errorPedido, setErrorPedido] = useState<string | null>(null);
  const [pedidoPendienteId, setPedidoPendienteId] = useState<string | null>(null);

  async function pagar() {
    setErrorPedido(null);

    if (!nombre.trim() || !apellidos.trim() || !email.trim() || !telefono.trim()) {
      setErrorPedido("Completa nombre, apellidos, correo y teléfono.");
      return;
    }

    if (!region || !comuna) {
      setErrorPedido("Elige tu región y comuna.");
      return;
    }

    if (modalidad === "domicilio" && (!calleEnvio.trim() || !numeroEnvio.trim())) {
      setErrorPedido("Completa la calle y el número para el despacho a domicilio.");
      return;
    }

    if (modalidad === "domicilio" && !direccionConfirmada) {
      setErrorPedido("Confirma tu dirección en el mapa antes de pagar.");
      return;
    }

    if (modalidad === "sucursal" && !sucursalCodigo) {
      setErrorPedido("Elige la sucursal Chilexpress donde quieres retirar.");
      return;
    }

    if (!opcionElegida) {
      setErrorPedido("Espera a que se calcule el envío o elige un método de despacho.");
      return;
    }

    setCreandoPedido(true);

    // Si ya existe un pedido pendiente (por ejemplo, el intento
    // anterior falló al crear la sesión en Getnet), no se crea uno
    // nuevo -- se reintenta el pago para el mismo pedido, que ya
    // tiene el stock reservado.
    let pedidoId = pedidoPendienteId;

    if (!pedidoId) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setErrorPedido("Debes iniciar sesión para completar la compra.");
        setCreandoPedido(false);
        return;
      }

      // crear_pedido_pendiente hace todo en un solo paso atómico dentro
      // de la base de datos: crea el pedido en estado "pendiente_pago",
      // guarda los items y reserva el stock de cada variante -- si a
      // algún producto no le alcanza el stock, no queda nada a medias.
      // Los precios de cada producto los toma de la tabla productos y
      // el costo de envío de la cotización guardada en el servidor
      // (p_cotizacion_envio_id), no de este componente.
      // El pedido se confirma como pagado recién cuando Getnet
      // confirma el pago (ver /api/getnet y /checkout/retorno).
      const { data: nuevoPedidoId, error: errorPedidoRpc } = await supabase.rpc(
        "crear_pedido_pendiente",
        {
          // Solo para comparar: la base recalcula el subtotal con los
          // precios guardados y rechaza el pedido si no coincide.
          p_subtotal_esperado: subtotal,
          p_cotizacion_envio_id: opcionElegida.id,
          // En retiro en sucursal la base usa la dirección de la
          // sucursal guardada en la cotización, no estos campos.
          p_direccion: modalidad === "domicilio" ? `${calleEnvio.trim()} ${numeroEnvio.trim()}` : null,
          p_region_code: region,
          p_comuna: comuna,
          p_calle: modalidad === "domicilio" ? calleEnvio.trim() : null,
          p_numero: modalidad === "domicilio" ? numeroEnvio.trim() : null,
          p_depto: modalidad === "domicilio" ? depto.trim() || null : null,
          p_destinatario_nombre: `${nombre.trim()} ${apellidos.trim()}`.trim(),
          p_destinatario_telefono: telefono.trim(),
          p_destinatario_email: email.trim(),
          p_items: items.map((item) => ({
            varianteId: item.id,
            cantidad: item.cantidad,
          })),
          p_codigo_descuento: codigoAplicado?.codigo ?? null,
        }
      );

      if (errorPedidoRpc || !nuevoPedidoId) {
        setErrorPedido(errorPedidoRpc?.message ?? "No se pudo crear el pedido.");
        setCreandoPedido(false);
        return;
      }

      pedidoId = nuevoPedidoId;
      setPedidoPendienteId(nuevoPedidoId);
      clearCart();
    }

    let respuesta: Response;
    let datos: { error?: string; processUrl?: string };
    try {
      respuesta = await fetch("/api/getnet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pedidoId }),
      });
      datos = await respuesta.json();
    } catch {
      // El pedido ya quedó creado: el botón pasa a "Reintentar pago".
      setCreandoPedido(false);
      setErrorPedido("No se pudo conectar con Getnet. Intenta de nuevo en unos minutos.");
      return;
    }
    setCreandoPedido(false);

    if (!respuesta.ok || !datos.processUrl) {
      setErrorPedido(datos.error ?? "No se pudo iniciar el pago con Getnet.");
      return;
    }

    window.location.assign(datos.processUrl);
  }

  if (items.length === 0 && !pedidoPendienteId) {
    return (
      <div className="flex min-h-[calc(100vh-5rem)] flex-col items-center justify-center gap-4 bg-negro text-hueso">
        <div className="w-full max-w-md px-6">
          <AvisosCarrito avisos={avisosCarrito} />
        </div>
        <p className="text-humo">Tu carrito está vacío.</p>
        <Link href="/" className="text-sm font-medium underline hover:opacity-70">
          Ir a la tienda
        </Link>
      </div>
    );
  }

  return (
    <div className="grid min-h-[calc(100vh-5rem)] w-full luz-izq bg-carbon text-hueso lg:grid-cols-2">
      <div className="border-b border-white/10 px-6 py-10 sm:px-12 lg:border-b-0">
        <div className="mx-auto flex max-w-md flex-col gap-8">
          <AvisosCarrito avisos={avisosCarrito} />
          {sesionIniciada === false && (
            <div className="rounded-xl border border-white/15 bg-grafito p-4 text-sm">
              <p className="font-medium">
                {vieneDeConfirmarCorreo()
                  ? "Tu cuenta ya está confirmada. Inicia sesión para cotizar el envío y pagar."
                  : "Inicia sesión para cotizar el envío y pagar."}
              </p>
              <p className="mt-1 text-humo">
                Tu carrito se mantiene.{" "}
                <Link href="/login?volver=/checkout" className="font-medium text-hueso underline">
                  Iniciar sesión
                </Link>{" "}
                o{" "}
                <Link href="/registro?volver=/checkout" className="font-medium text-hueso underline">
                  crear una cuenta
                </Link>
                .
              </p>
            </div>
          )}

          <div>
            <h2 className="text-2xl font-bold">Contacto</h2>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <input
                aria-label="Nombre"
                placeholder="Nombre"
                maxLength={60}
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className={inputClass}
              />
              <input
                aria-label="Apellidos"
                placeholder="Apellidos"
                maxLength={60}
                value={apellidos}
                onChange={(e) => setApellidos(e.target.value)}
                className={inputClass}
              />
            </div>
            <input
              type="email"
              aria-label="Correo electrónico"
              placeholder="Correo electrónico"
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`${inputClass} mt-3`}
            />
            <input
              type="tel"
              aria-label="Teléfono"
              placeholder="Teléfono"
              maxLength={20}
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              className={`${inputClass} mt-3`}
            />
          </div>

          <div>
            <h2 className="text-2xl font-bold">Entrega</h2>

            <div className="mt-3 flex flex-col gap-3">
              {hayRetiro && (
                <div className="grid grid-cols-2 gap-3">
                  {(
                    [
                      { valor: "domicilio", titulo: "Despacho a domicilio", detalle: "Chilexpress te lo lleva a tu casa" },
                      { valor: "sucursal", titulo: "Retiro en sucursal", detalle: "Lo retiras en una sucursal Chilexpress" },
                    ] as const
                  ).map((op) => (
                    <label
                      key={op.valor}
                      className={`flex cursor-pointer flex-col gap-0.5 rounded-xl border p-4 text-base ${
                        modalidad === op.valor ? "border-lobo bg-grafito" : "border-[#6b6b75]"
                      }`}
                    >
                      <span className="flex items-center gap-2 font-medium">
                        <input
                          type="radio"
                          name="modalidad"
                          checked={modalidad === op.valor}
                          onChange={() => setModalidad(op.valor)}
                          className="h-5 w-5 shrink-0 accent-lobo"
                        />
                        {op.titulo}
                      </span>
                      <span className="pl-6 text-xs text-humo">{op.detalle}</span>
                    </label>
                  ))}
                </div>
              )}
              {!hayRetiro && (
                <p className="text-sm text-humo">Despacho a domicilio con Chilexpress.</p>
              )}

              <div className="grid grid-cols-2 gap-3">
                <select
                  aria-label="Región"
                  className={inputClass}
                  value={region}
                  onChange={(e) => {
                    setRegion(e.target.value);
                    setComuna("");
                  }}
                >
                  <option value="" disabled>
                    Región
                  </option>
                  {REGIONES_CHILE.map((r) => (
                    <option key={r.codigo} value={r.codigo}>
                      {r.nombre}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Comuna"
                  className={inputClass}
                  value={comuna}
                  disabled={!region}
                  onChange={(e) => setComuna(e.target.value)}
                >
                  <option value="">Comuna</option>
                  {comunas.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {modalidad === "domicilio" && (
                <>
                  <div className="grid grid-cols-[1fr_120px] gap-3">
                    <input
                      aria-label="Calle"
                      placeholder="Calle"
                      maxLength={100}
                      value={calleEnvio}
                      onChange={(e) => setCalleEnvio(e.target.value)}
                      className={inputClass}
                    />
                    <input
                      aria-label="Número"
                      placeholder="Número"
                      maxLength={10}
                      value={numeroEnvio}
                      onChange={(e) => setNumeroEnvio(e.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <input
                    aria-label="Casa, departamento, etc. (opcional)"
                    placeholder="Casa, departamento, etc. (opcional)"
                    maxLength={50}
                    value={depto}
                    onChange={(e) => setDepto(e.target.value)}
                    className={inputClass}
                  />

                  {/* Mapa para confirmar la dirección. La key lo reinicia al cambiarla. */}
                  <MapaDireccion
                    key={claveDireccion}
                    calle={calleEnvio}
                    numero={numeroEnvio}
                    comuna={comuna}
                    region={REGIONES_CHILE.find((r) => r.codigo === region)?.nombre ?? ""}
                    confirmada={direccionConfirmada}
                    onConfirmar={confirmarDireccion}
                  />
                </>
              )}

              {modalidad === "sucursal" && (
                <>
                  {!comuna && (
                    <div className="rounded-xl bg-grafito p-4 text-sm text-humo">
                      Elige tu región y comuna para ver las sucursales Chilexpress.
                    </div>
                  )}
                  {comuna && cargandoSucursales && (
                    <div className="rounded-xl bg-grafito p-4 text-sm text-humo">Buscando sucursales...</div>
                  )}
                  {comuna && !cargandoSucursales && errorSucursales && (
                    <div className="rounded-xl bg-grafito p-4 text-sm text-aviso">{errorSucursales}</div>
                  )}
                  {comuna && !cargandoSucursales && sucursales.length > 0 && (
                    <select
                      aria-label="Sucursal"
                      className={inputClass}
                      value={sucursalCodigo}
                      onChange={(e) => setSucursalCodigo(e.target.value)}
                    >
                      <option value="" disabled>
                        Elige la sucursal donde retirar
                      </option>
                      {sucursales.map((s) => (
                        <option key={s.codigo} value={s.codigo}>
                          {s.nombre} — {s.direccion}
                        </option>
                      ))}
                    </select>
                  )}
                </>
              )}
            </div>
          </div>

          <div>
            <h2 className="text-2xl font-bold">Métodos de envío</h2>

            {!destinoListo && (
              <div className="mt-3 rounded-xl bg-grafito p-4 text-sm text-humo">
                {modalidad === "sucursal"
                  ? "Elige tu comuna y la sucursal para ver el costo de envío."
                  : "Ingresa tu dirección de envío para ver los métodos disponibles."}
              </div>
            )}

            {destinoListo && cargandoEnvio && (
              <div className="mt-3 rounded-xl bg-grafito p-4 text-sm text-humo">
                Calculando el costo de envío...
              </div>
            )}

            {destinoListo && !cargandoEnvio && errorEnvio && (
              <div className="mt-3 rounded-xl bg-grafito p-4 text-sm text-aviso">{errorEnvio}</div>
            )}

            {destinoListo && !cargandoEnvio && !errorEnvio && (
              <div className="mt-3 flex flex-col gap-2">
                {opcionesEnvio.map((opcion) => (
                  <label
                    key={opcion.id}
                    className={`flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-4 text-base ${
                      opcionSeleccionada === opcion.id ? "border-lobo bg-grafito" : "border-[#6b6b75]"
                    }`}
                  >
                    <span className="flex items-start gap-2">
                      <input
                        type="radio"
                        name="envio"
                        checked={opcionSeleccionada === opcion.id}
                        onChange={() => setOpcionSeleccionada(opcion.id)}
                        className="mt-0.5 h-5 w-5 shrink-0 accent-lobo"
                      />
                      <span className="flex flex-col">
                        {nombreOpcion(opcion)}
                        {opcion.plazo && (
                          <span className="mt-0.5 text-xs font-normal text-humo">
                            Entrega estimada: {opcion.plazo} desde que se despacha tu pedido.
                          </span>
                        )}
                      </span>
                    </span>
                    <span className="shrink-0 font-medium">{formatoPrecio.format(opcion.precio)}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="text-2xl font-bold">Pago</h2>
            <p className="text-sm text-humo">
              Todas las transacciones son seguras y están encriptadas con Getnet.
            </p>

            <div className="mt-3 flex flex-col items-center gap-3 rounded-xl border border-white/15 bg-grafito px-4 py-6">
              {/* Logo de Getnet con las tarjetas aceptadas (Visa, Mastercard,
                  Magna, Amex, Diners, Redcompra). public/images/pago-getnet.webp */}
              <Image
                src="/images/pago-getnet.webp"
                alt="Pago con Getnet by Santander: Visa, Mastercard, Magna, American Express, Diners Club y Redcompra"
                width={299}
                height={208}
                className="h-auto w-56"
              />
              <span className="text-sm text-humo">Tarjeta de crédito, débito o prepago</span>
            </div>
          </div>

          {errorPedido && <p className="text-sm text-aviso">{errorPedido}</p>}

          <button
            type="button"
            onClick={pagar}
            disabled={creandoPedido}
            className="boton boton-principal"
          >
            {creandoPedido
              ? "Procesando..."
              : pedidoPendienteId
              ? "Reintentar pago"
              : "Ir a pagar"}
          </button>
          <p className="text-sm leading-relaxed text-humo">
            Al pagar aceptas nuestros{" "}
            <Link href="/politicas/terminos" target="_blank" className="underline">
              Términos del servicio
            </Link>{" "}
            y la{" "}
            <Link href="/politicas/privacidad" target="_blank" className="underline">
              Política de privacidad
            </Link>
            . Tienes derecho a retracto dentro de 10 días desde que recibes tu pedido y a 6 meses
            de garantía legal (
            <Link href="/politicas/devoluciones" target="_blank" className="underline">
              ver política de devoluciones
            </Link>
            ).
          </p>
        </div>
      </div>

      <div className="px-6 py-10 sm:px-12 lg:sticky lg:top-20 lg:h-fit lg:self-start">
        <div className="mx-auto flex max-w-md flex-col gap-6">
          <ul className="flex flex-col gap-4">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-4">
                <div className="relative h-20 w-16 shrink-0 rounded-xl bg-[#d6d7d9]">
                  {item.imagenUrl && (
                    <Image
                      src={urlMiniatura(item.imagenUrl)}
                      alt={item.nombre}
                      fill
                      sizes="64px"
                      className="rounded-xl object-cover mix-blend-multiply"
                    />
                  )}
                  <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-negro text-xs text-white">
                    {item.cantidad}
                  </span>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">{item.nombre}</p>
                  {(item.talla || item.color) && (
                    <p className="text-xs text-humo">
                      {[item.talla ? `Talla ${item.talla}` : null, item.color]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                </div>
                <span className="text-sm font-medium">
                  {formatoPrecio.format(item.precio * item.cantidad)}
                </span>
              </li>
            ))}
          </ul>

          {codigoAplicado ? (
            <div className="flex items-center justify-between rounded-xl border border-white/15 bg-grafito px-4 py-3 text-sm">
              <span>
                Código <span className="font-semibold">{codigoAplicado.codigo}</span> aplicado
              </span>
              <button
                type="button"
                onClick={quitarCodigo}
                className="text-xs font-medium text-humo hover:opacity-70"
              >
                Quitar
              </button>
            </div>
          ) : (
            <div className="flex gap-3">
              <input
                aria-label="Código de descuento"
                placeholder="Código de descuento"
                maxLength={30}
                value={codigoInput}
                onChange={(e) => setCodigoInput(e.target.value)}
                className={inputClass}
              />
              <button
                type="button"
                onClick={aplicarCodigo}
                disabled={aplicandoCodigo}
                className="rounded-xl border border-white/20 bg-grafito px-5 text-base font-bold hover:bg-white/15 disabled:opacity-50"
              >
                {aplicandoCodigo ? "..." : "Aplicar"}
              </button>
            </div>
          )}
          {errorCodigo && <p className="text-sm text-aviso">{errorCodigo}</p>}

          <div className="flex flex-col gap-2 border-t border-white/10 pt-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-humo">Subtotal</span>
              <span>{formatoPrecio.format(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-humo">Envío</span>
              <span className={opcionElegida === null ? "text-humo" : undefined}>
                {opcionElegida === null
                  ? "Introducir la dirección de envío"
                  : formatoPrecio.format(costoEnvio)}
              </span>
            </div>
            {codigoAplicado && (
              <div className="flex items-center justify-between text-aviso">
                <span>Descuento ({codigoAplicado.codigo})</span>
                <span>-{formatoPrecio.format(descuento)}</span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-4 text-2xl font-bold tabular-nums">
            <span>Total</span>
            <span>
              <span className="mr-1 text-xs font-normal text-humo">CLP</span>
              {formatoPrecio.format(total)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
