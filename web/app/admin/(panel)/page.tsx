import { Suspense } from "react";
import { getSessionPerfil } from "@/lib/auth/session";

async function AdminHomeContent() {
  const perfil = await getSessionPerfil();
  return (
    <section className="space-y-4">
      <div>
        <p className="font-ff-data text-xs uppercase tracking-widest text-ff-primary">Admin</p>
        <h1 className="text-2xl font-semibold text-ff-text">Gestión de OTs</h1>
        <p className="mt-1 text-sm text-ff-text-muted">
          Sesión activa{perfil ? `: ${perfil.nombre}` : ""}. Las pantallas admin se implementan en `feat-admin-ots`.
        </p>
      </div>
      <div className="rounded-xl border border-ff-border bg-ff-surface p-4 text-sm text-ff-text-muted">
        Placeholder de la experiencia admin (A2/A3). Acceso protegido por rol.
      </div>
    </section>
  );
}

export default function AdminHomePage() {
  return (
    <Suspense fallback={<div className="p-4 text-sm text-ff-text-muted">Cargando...</div>}>
      <AdminHomeContent />
    </Suspense>
  );
}
