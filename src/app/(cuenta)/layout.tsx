import { CartProvider } from "@/lib/cart";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { HeroProvider } from "@/lib/hero";

export default function CuentaLayout({ children }: { children: React.ReactNode }) {
  return (
    // El menú muestra cuántos productos hay en el carrito.
    <CartProvider>
      <HeroProvider>
        <div className="tienda flex flex-1 flex-col">
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </div>
      </HeroProvider>
    </CartProvider>
  );
}
