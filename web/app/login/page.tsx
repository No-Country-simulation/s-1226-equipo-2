import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionPerfil, getHomePathForRol } from "@/lib/auth/session";
import { LoginBrand, LoginForm, SecureNote } from "@/app/_components/login-form";

async function TecnicoLoginGate() {
  const perfil = await getSessionPerfil();
  if (perfil) {
    redirect(getHomePathForRol(perfil.rol));
  }

  return (
    <div className="flex w-full max-w-[390px] flex-col gap-6">
      <LoginBrand />
      <LoginForm
        title="Iniciar sesión"
        expectedRole="tecnico"
        alternateHref="/admin/login"
        alternateLabel="Soy administrador"
        emailPlaceholder="tecnico@empresa.com"
        brand="tecnico"
      />
      <SecureNote />
    </div>
  );
}

export default function TecnicoLoginPage() {
  return (
    <main className="flex min-h-screen justify-center bg-ff-bg px-6 pb-8 pt-12">
      <div className="flex w-full max-w-[390px] items-center">
        <Suspense fallback={<div className="p-6 font-ff-sans text-sm text-ff-text-muted">Cargando...</div>}>
          <TecnicoLoginGate />
        </Suspense>
      </div>
    </main>
  );
}
