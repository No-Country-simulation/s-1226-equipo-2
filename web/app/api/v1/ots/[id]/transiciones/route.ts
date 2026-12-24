import { NextResponse } from "next/server";
import { getSessionPerfil } from "@/lib/auth/session";
import { getOtsModeGuard, getOtDetalleMock, transicionarOtMock, type TransicionarInput } from "@/lib/api/ots";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const guard = getOtsModeGuard();
  if (!guard.ok) return NextResponse.json(guard.body, { status: guard.status });

  const perfil = await getSessionPerfil();
  if (!perfil) {
    return NextResponse.json({ error: "unauthorized", message: "Sesión ausente o inválida." }, { status: 401 });
  }
  if (perfil.rol !== "admin") {
    return NextResponse.json({ error: "forbidden", message: "Solo admin puede ver el detalle de OTs." }, { status: 403 });
  }

  const { id } = await params;
  const ot = getOtDetalleMock(id);
  if (!ot) {
    return NextResponse.json({ error: "no_encontrado", message: "OT no encontrada." }, { status: 404 });
  }
  return NextResponse.json(ot, { status: 200 });
}

export async function POST(request: Request, { params }: Context) {
  const guard = getOtsModeGuard();
  if (!guard.ok) return NextResponse.json(guard.body, { status: guard.status });

  const perfil = await getSessionPerfil();
  if (!perfil) {
    return NextResponse.json({ error: "unauthorized", message: "Sesión ausente o inválida." }, { status: 401 });
  }
  if (perfil.rol !== "admin") {
    return NextResponse.json({ error: "forbidden", message: "Solo admin puede ejecutar transiciones." }, { status: 403 });
  }

  const { id } = await params;
  let input: TransicionarInput;
  try {
    input = (await request.json()) as TransicionarInput;
  } catch {
    return NextResponse.json({ error: "bad_request", message: "Body JSON inválido." }, { status: 400 });
  }

  const result = transicionarOtMock(id, input);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, mensaje: result.message, message: result.message, estado_actual: result.estado_actual },
      { status: result.status }
    );
  }
  return NextResponse.json(result.ot, { status: 200 });
}
