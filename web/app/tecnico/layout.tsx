import { Suspense } from "react";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getSessionPerfil, getHomePathForRol } from "@/lib/auth/session";
import { SyncProvider } from "@/app/tecnico/_components/sync-provider";
import { SyncIndicator } from "@/app/tecnico/_components/sync-indicator";
import { TecnicoLogoutButton } from "@/app/tecnico/_components/tecnico-logout-button";

async function TecnicoGuard({ children }: { children: ReactNode }) {
  const perfil = await getSessionPerfil();
  if (!perfil) {
    redirect("/login");
  }
  if (perfil.rol !== "tecnico") {
    redirect(getHomePathForRol(perfil.rol));
  }

  return (
    <SyncProvider>
      <main className="mx-auto min-h-screen w-full max-w-107.5 bg-ff-bg shadow-sm">
        <header className="flex items-center justify-between gap-2 border-b border-ff-border bg-ff-surface px-4 py-3">
          <div>
            <p className="text-xs text-ff-text-muted">FieldFlow</p>
            <p className="text-sm font-medium text-ff-text">{perfil.nombre}</p>
          </div>
          <div className="flex items-center gap-2">
            <SyncIndicator />
            <TecnicoLogoutButton />
          </div>
        </header>
        <div className="p-4">{children}</div>
      </main>
    </SyncProvider>
  );
}

export default function TecnicoLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<main className="mx-auto min-h-screen w-full max-w-107.5 bg-ff-bg p-4 text-sm text-ff-text-muted">Cargando...</main>}>
      <TecnicoGuard>{children}</TecnicoGuard>
    </Suspense>
  );
}
