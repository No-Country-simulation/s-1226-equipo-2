import { NextResponse } from "next/server";
import { autorizarSync } from "@/lib/api/sync-guards";
import { listarCambiosSyncMock } from "@/lib/api/sync";

export async function GET() {
  const auth = await autorizarSync();
  if (!auth.ok) return auth.response;
  return NextResponse.json(listarCambiosSyncMock(auth.perfil), { status: 200 });
}
