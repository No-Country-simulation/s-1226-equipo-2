import { NextResponse } from "next/server";
import { autorizarSync } from "@/lib/api/sync-guards";
import { simularConflicto409Mock } from "@/lib/api/sync";

export async function POST() {
  const auth = await autorizarSync();
  if (!auth.ok) return auth.response;

  const cambio = simularConflicto409Mock(auth.perfil);
  if (!cambio) {
    return NextResponse.json(
      { error: "no_encontrado", message: "No hay cambio de conflicto para este técnico." },
      { status: 404 }
    );
  }
  return NextResponse.json({ cambio }, { status: 200 });
}
