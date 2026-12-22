import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionPerfil, getHomePathForRol } from "@/lib/auth/session";
import { LoginForm } from "@/app/_components/login-form";

async function AdminLoginGate() {
  const perfil = await getSessionPerfil();
  if (perfil) {
    redirect(getHomePathForRol(perfil.rol));
  }

  return (
    <LoginForm
      title="Ingreso administrador"
      subtitle="Accede para gestionar órdenes y seguimiento."
      expectedRole="admin"
      alternateHref="/login"
      alternateLabel="Soy técnico"
    />
  );
}

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-ff-bg p-4">
      <div className="w-full max-w-md">
        <Suspense fallback={<div className="p-6 text-sm text-ff-text-muted">Cargando...</div>}>
          <AdminLoginGate />
        </Suspense>
      </div>
    </main>
  );
}
