import { Suspense } from "react";
import { getSessionPerfil } from "@/lib/auth/session";

async function TecnicoHomeContent() {
  const perfil = await getSessionPerfil();
  return (
    <section className="space-y-4">
      <div>
        <p className="font-ff-data text-xs uppercase tracking-widest text-ff-primary">Técnico</p>
        <h1 className="text-2xl font-semibold text-ff-text">Mis OTs</h1>
        <p className="mt-1 text-sm text-ff-text-muted">
          Sesión activa{perfil ? `: ${perfil.nombre}` : ""}. Las pantallas de OTs se implementan en `feat-ots-tecnico`.
        </p>
      </div>
      <div className="rounded-xl border border-ff-border bg-ff-surface p-4 text-sm text-ff-text-muted">
        Placeholder de la experiencia técnico (T2/T3). Acceso protegido por rol.
      </div>
    </section>
  );
}

export default function TecnicoHomePage() {
  return (
    <Suspense fallback={<div className="p-4 text-sm text-ff-text-muted">Cargando...</div>}>
      <TecnicoHomeContent />
    </Suspense>
  );
}
