import { NextResponse } from "next/server";
import { autorizarSync } from "@/lib/api/sync-guards";
import { reintentarCambioSyncMock } from "@/lib/api/sync";

type Context = { params: Promise<{ cambio_id: string }> };

export async function POST(_request: Request, { params }: Context) {
  const auth = await autorizarSync();
  if (!auth.ok) return auth.response;

  const { cambio_id } = await params;
  const result = reintentarCambioSyncMock(cambio_id, auth.perfil);
  if (!result.ok) {
    return NextResponse.json(
      {
        error: result.error,
        message: result.message,
        ...("estado_actual" in result ? { estado_actual: result.estado_actual } : {}),
      },
      { status: result.status }
    );
  }
  return NextResponse.json({ id: result.id, estado: result.estado }, { status: 200 });
}
