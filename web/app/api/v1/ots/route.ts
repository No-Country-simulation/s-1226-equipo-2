import { NextResponse } from "next/server";
import { getSessionPerfil } from "@/lib/auth/session";
import { getOtsModeGuard, listOtsMock } from "@/lib/api/ots";

export async function GET() {
  const guard = getOtsModeGuard();
  if (!guard.ok) {
    return NextResponse.json(guard.body, { status: guard.status });
  }

  const perfil = await getSessionPerfil();
  if (!perfil) {
    return NextResponse.json(
      { error: "unauthorized", message: "Sesión ausente o inválida." },
      { status: 401 }
    );
  }
  if (perfil.rol !== "admin") {
    return NextResponse.json(
      { error: "forbidden", message: "Solo admin puede listar OTs." },
      { status: 403 }
    );
  }

  return NextResponse.json({ items: listOtsMock() }, { status: 200 });
}
