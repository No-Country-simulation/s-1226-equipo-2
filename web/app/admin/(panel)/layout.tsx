import { Suspense } from "react";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getSessionPerfil, getHomePathForRol } from "@/lib/auth/session";
import { LogoutButton } from "@/app/_components/logout-button";

async function AdminGuard({ children }: { children: ReactNode }) {
  const perfil = await getSessionPerfil();
  if (!perfil) {
    redirect("/admin/login");
  }
  if (perfil.rol !== "admin") {
    redirect(getHomePathForRol(perfil.rol));
  }

  return (
    <div className="min-h-screen bg-ff-bg">
      <header className="flex h-18 items-center justify-between border-b border-ff-border bg-ff-surface px-8">
        <div>
          <span className="font-semibold text-ff-text">FieldFlow Admin</span>
          <span className="ml-3 text-sm text-ff-text-muted">{perfil.nombre}</span>
        </div>
        <LogoutButton redirectTo="/admin/login" />
      </header>
      <main className="mx-auto w-full max-w-360 p-8">{children}</main>
    </div>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ff-bg p-8 text-sm text-ff-text-muted">Cargando...</div>}>
      <AdminGuard>{children}</AdminGuard>
    </Suspense>
  );
}
