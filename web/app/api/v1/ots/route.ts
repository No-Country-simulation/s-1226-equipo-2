import { NextResponse } from "next/server";
import { getSessionPerfil } from "@/lib/auth/session";
import { createOtMock, getOtsModeGuard, listOtsMock, type OtCrearInput } from "@/lib/api/ots";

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

export async function POST(request: Request) {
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
      { error: "forbidden", message: "Solo admin puede crear OTs." },
      { status: 403 }
    );
  }

  let body: OtCrearInput;
  try {
    body = (await request.json()) as OtCrearInput;
  } catch {
    return NextResponse.json({ error: "bad_request", message: "Body JSON inválido." }, { status: 400 });
  }

  const result = createOtMock(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error, message: result.message }, { status: result.status });
  }

  return NextResponse.json({ id: result.ot.id, codigo: result.ot.codigo, estado: result.ot.estado }, { status: 201 });
}
