import { Suspense } from "react";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getSessionPerfil, getHomePathForRol } from "@/lib/auth/session";
import { LogoutButton } from "@/app/_components/logout-button";

async function TecnicoGuard({ children }: { children: ReactNode }) {
  const perfil = await getSessionPerfil();
  if (!perfil) {
    redirect("/login");
  }
  if (perfil.rol !== "tecnico") {
    redirect(getHomePathForRol(perfil.rol));
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-107.5 bg-ff-bg shadow-sm">
      <header className="flex items-center justify-between border-b border-ff-border bg-ff-surface px-4 py-3">
        <div>
          <p className="text-xs text-ff-text-muted">FieldFlow</p>
          <p className="text-sm font-medium text-ff-text">{perfil.nombre}</p>
        </div>
        <LogoutButton redirectTo="/login" />
      </header>
      <div className="p-4">{children}</div>
    </main>
  );
}

export default function TecnicoLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<main className="mx-auto min-h-screen w-full max-w-107.5 bg-ff-bg p-4 text-sm text-ff-text-muted">Cargando...</main>}>
      <TecnicoGuard>{children}</TecnicoGuard>
    </Suspense>
  );
}
