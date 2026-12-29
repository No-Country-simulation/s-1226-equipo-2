import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionPerfil } from "@/lib/auth/session";
import { OtDetalleScreen } from "./_components/ot-detalle-screen";

type Props = { params: Promise<{ id: string }> };

async function OtDetalleContenido({ params }: Props) {
  const { id } = await params;
  const perfil = await getSessionPerfil();
  if (!perfil || perfil.rol !== "tecnico") {
    redirect("/login");
  }
  return <OtDetalleScreen otId={id} perfil={perfil} />;
}

export default function OtDetallePage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <div className="p-4 text-sm text-ff-text-muted">
          Cargando detalle de la OT...
        </div>
      }
    >
      <OtDetalleContenido params={params} />
    </Suspense>
  );
}