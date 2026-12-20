"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";

export type CartItem = {
  id: string;
  productoId: string;
  nombre: string;
  precio: number;
  talla: string | null;
  color: string | null;
  stockMaximo: number | null;
  imagenUrl: string | null;
  // true si `precio` corresponde al precio de oferta del producto en
  // el momento en que se agregó al carrito (no se recalcula solo).
  enOferta: boolean;
  cantidad: number;
};

type CartContextValue = {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "cantidad">, cantidad: number) => void;
  removeItem: (id: string) => void;
  updateCantidad: (id: string, cantidad: number) => void;
  clearCart: () => void;
  subtotal: number;
  // Revisa contra la base el precio, el stock y si el producto sigue a
  // la venta, corrige el carrito y devuelve avisos para el cliente.
  refrescarCarrito: () => Promise<string[]>;
  // true cuando el carrito ya se leyó desde localStorage.
  cargado: boolean;
};

type VarianteActual = {
  id: string;
  stock: number;
  productos: {
    nombre: string;
    precio: number;
    precio_oferta: number | null;
    oferta_hasta: string | null;
    activo: boolean | null;
  } | null;
};

const formatoPrecio = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" });

// Mismo criterio que crear_pedido_pendiente en la base: la oferta vale
// si tiene precio y no tiene fecha de término o todavía no vence.
function precioVigente(p: NonNullable<VarianteActual["productos"]>) {
  const ofertaVigente =
    p.precio_oferta !== null && (p.oferta_hasta === null || new Date(p.oferta_hasta).getTime() > Date.now());
  return { precio: ofertaVigente ? (p.precio_oferta as number) : p.precio, enOferta: ofertaVigente };
}

const CartContext = createContext<CartContextValue | null>(null);

const STORAGE_KEY = "tamehouse-carrito";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [cargado, setCargado] = useState(false);

  useEffect(() => {
    const guardado = localStorage.getItem(STORAGE_KEY);
    if (guardado) {
      try {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial del carrito desde localStorage al montar
        setItems(JSON.parse(guardado));
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setCargado(true);
  }, []);

  useEffect(() => {
    if (cargado) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, cargado]);

  function addItem(item: Omit<CartItem, "cantidad">, cantidad: number) {
    setItems((prev) => {
      const existente = prev.find((i) => i.id === item.id);
      if (existente) {
        const tope = existente.stockMaximo ?? Infinity;
        return prev.map((i) =>
          i.id === item.id ? { ...i, cantidad: Math.min(tope, i.cantidad + cantidad) } : i
        );
      }
      const tope = item.stockMaximo ?? Infinity;
      return [...prev, { ...item, cantidad: Math.min(tope, cantidad) }];
    });
  }

  function removeItem(id: string) {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  function updateCantidad(id: string, cantidad: number) {
    setItems((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i;
        const tope = i.stockMaximo ?? Infinity;
        return { ...i, cantidad: Math.min(tope, Math.max(1, cantidad)) };
      })
    );
  }

  function clearCart() {
    setItems([]);
  }

  // Referencia al carrito actual, para que refrescarCarrito lea siempre
  // la última versión sin tener que recrearse en cada cambio.
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const refrescarCarrito = useCallback(async (): Promise<string[]> => {
    const actuales = itemsRef.current;
    if (actuales.length === 0) return [];

    const { data, error } = await supabase
      .from("variantes")
      .select("id, stock, productos(nombre, precio, precio_oferta, oferta_hasta, activo)")
      .in(
        "id",
        actuales.map((i) => i.id)
      );

    // Si la revisión falla, el carrito se deja como está: la base vuelve
    // a validar todo al crear el pedido.
    if (error || !data) return [];

    const porId = new Map((data as unknown as VarianteActual[]).map((v) => [v.id, v]));
    const avisos: string[] = [];
    const nuevos: CartItem[] = [];

    for (const item of actuales) {
      const nombre = item.talla ? `${item.nombre} (talla ${item.talla})` : item.nombre;
      const variante = porId.get(item.id);
      const producto = variante?.productos;

      if (!variante || !producto || !producto.activo) {
        avisos.push(`${nombre} ya no está disponible y se quitó del carrito.`);
        continue;
      }
      if (variante.stock <= 0) {
        avisos.push(`${nombre} se agotó y se quitó del carrito.`);
        continue;
      }

      const { precio, enOferta } = precioVigente(producto);
      if (precio !== item.precio) {
        avisos.push(
          `El precio de ${nombre} cambió de ${formatoPrecio.format(item.precio)} a ${formatoPrecio.format(precio)}.`
        );
      }

      let cantidad = item.cantidad;
      if (cantidad > variante.stock) {
        cantidad = variante.stock;
        avisos.push(`Solo quedan ${variante.stock} de ${nombre}: ajustamos la cantidad.`);
      }

      nuevos.push({ ...item, precio, enOferta, stockMaximo: variante.stock, cantidad });
    }

    // Solo se reemplaza si algo cambió, para no reescribir el carrito
    // (ni re-cotizar el envío) en cada visita.
    const cambio =
      nuevos.length !== actuales.length ||
      nuevos.some((n, idx) => {
        const a = actuales[idx];
        return (
          n.id !== a.id ||
          n.precio !== a.precio ||
          n.cantidad !== a.cantidad ||
          n.enOferta !== a.enOferta ||
          n.stockMaximo !== a.stockMaximo
        );
      });
    if (cambio) setItems(nuevos);

    return avisos;
  }, []);

  const subtotal = items.reduce((suma, i) => suma + i.precio * i.cantidad, 0);

  return (
    <CartContext.Provider
      value={{ items, addItem, removeItem, updateCantidad, clearCart, subtotal, refrescarCarrito, cargado }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart debe usarse dentro de CartProvider");
  return ctx;
}

// Revisa el carrito una vez, apenas termina de cargarse, y devuelve los
// avisos para mostrar (precio cambiado, agotado, ya no disponible).
export function useRevisionCarrito() {
  const { cargado, refrescarCarrito } = useCart();
  const [avisos, setAvisos] = useState<string[]>([]);
  const revisado = useRef(false);

  useEffect(() => {
    if (!cargado || revisado.current) return;
    revisado.current = true;
    refrescarCarrito().then(setAvisos);
  }, [cargado, refrescarCarrito]);

  return avisos;
}
