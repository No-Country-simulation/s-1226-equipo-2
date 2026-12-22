import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionPerfil, getHomePathForRol } from "@/lib/auth/session";
import { LoginForm } from "@/app/_components/login-form";

async function TecnicoLoginGate() {
  const perfil = await getSessionPerfil();
  if (perfil) {
    redirect(getHomePathForRol(perfil.rol));
  }

  return (
    <LoginForm
      title="Ingreso técnico"
      subtitle="Accede para ver y gestionar tus órdenes de trabajo."
      expectedRole="tecnico"
      alternateHref="/admin/login"
      alternateLabel="Soy administrador"
    />
  );
}

export default function TecnicoLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-ff-bg p-4">
      <div className="w-full max-w-md">
        <Suspense fallback={<div className="p-6 text-sm text-ff-text-muted">Cargando...</div>}>
          <TecnicoLoginGate />
        </Suspense>
      </div>
    </main>
  );
}
