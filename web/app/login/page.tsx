import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionPerfil, getHomePathForRol } from "@/lib/auth/session";
import { LoginForm, SecureNote } from "@/app/_components/login-form";
import { BrandLogo } from "../_components/Brandlogo";

async function TecnicoLoginGate() {
  const perfil = await getSessionPerfil();
  if (perfil) {
    redirect(getHomePathForRol(perfil.rol));
  }

  return (
    <div className="flex w-full max-w-97.5 flex-col gap-6">
    
      <div className="h-24 mb-3 flex justify-center">
        <BrandLogo size="auth" priority />
      </div>     
    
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
      <div className="flex w-full max-w-97.5 items-center">
        <Suspense fallback={<div className="p-6 font-ff-sans text-sm text-ff-text-muted">Cargando...</div>}>
          <TecnicoLoginGate />
        </Suspense>
      </div>
    </main>
  );
}
