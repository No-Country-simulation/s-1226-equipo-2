import { redirect } from "next/navigation";
import { getSessionPerfil } from "@/lib/auth/session";
import { OtDetalleScreen } from "./_components/ot-detalle-screen";

type Props = { params: Promise<{ id: string }> };

export default async function OtDetallePage({ params }: Props) {
  const { id } = await params;
  const perfil = await getSessionPerfil();
  if (!perfil || perfil.rol !== "tecnico") {
    redirect("/login");
  }
  return <OtDetalleScreen otId={id} perfil={perfil} />;
}
