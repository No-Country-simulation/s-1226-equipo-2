import { NextResponse } from "next/server";
import { autorizarSync } from "@/lib/api/sync-guards";
import { refrescarConflictoSyncMock } from "@/lib/api/sync";

type Context = { params: Promise<{ cambio_id: string }> };

export async function POST(_request: Request, { params }: Context) {
  const auth = await autorizarSync();
  if (!auth.ok) return auth.response;

  const { cambio_id } = await params;
  const cambio = refrescarConflictoSyncMock(cambio_id, auth.perfil);
  if (!cambio) {
    return NextResponse.json(
      { error: "no_encontrado", message: "Conflicto de sincronización no encontrado." },
      { status: 404 }
    );
  }
  return NextResponse.json({ cambio }, { status: 200 });
}
