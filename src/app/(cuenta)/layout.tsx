import { CartProvider } from "@/lib/cart";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { HeroProvider } from "@/lib/hero";

export default function CuentaLayout({ children }: { children: React.ReactNode }) {
  return (
    // El menú muestra cuántos productos hay en el carrito.
    <CartProvider>
      <HeroProvider>
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </HeroProvider>
    </CartProvider>
  );
}
