"use client";

import { useState } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminSidebar from "@/components/admin/AdminSidebar";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [menuAbierto, setMenuAbierto] = useState(false);

  // En computador el menú es una columna fija a la izquierda; en celular
  // queda una barra arriba y el menú se abre como cajón.
  return (
    <div className="min-h-screen bg-zinc-50 font-sans text-zinc-900 antialiased dark:bg-zinc-950 dark:text-zinc-100">
      <AdminHeader onAbrirMenu={() => setMenuAbierto(true)} />
      <AdminSidebar abierto={menuAbierto} onCerrar={() => setMenuAbierto(false)} />
      <main className="min-w-0 px-4 py-6 sm:px-8 sm:py-10 md:ml-60">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
