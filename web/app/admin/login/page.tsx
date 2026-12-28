import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionPerfil, getHomePathForRol } from "@/lib/auth/session";
import { AdminTopBar, LoginForm } from "@/app/_components/login-form";

async function AdminLoginGate() {
  const perfil = await getSessionPerfil();
  if (perfil) {
    redirect(getHomePathForRol(perfil.rol));
  }

  return (
    <LoginForm
      title="Iniciar sesión"
      subtitle="Gestiona órdenes, técnicos y seguimiento operativo."
      expectedRole="admin"
      alternateHref="/login"
      alternateLabel="Soy técnico"
      emailPlaceholder="admin@empresa.com"
      brand="admin"
    />
  );
}

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen flex-col bg-ff-bg">
      <AdminTopBar />
      <div className="flex flex-1 items-center justify-center px-6 py-10">
        <Suspense fallback={<div className="p-6 font-ff-sans text-sm text-ff-text-muted">Cargando...</div>}>
          <AdminLoginGate />
        </Suspense>
      </div>
    </main>
  );
}
