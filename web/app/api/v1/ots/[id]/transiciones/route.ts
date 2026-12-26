import { NextResponse } from "next/server";
import { getSessionPerfil } from "@/lib/auth/session";
import { getOtsModeGuard, getOtDetalleMock, transicionarOtMock, type TransicionarInput } from "@/lib/api/ots";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const guard = getOtsModeGuard();
  if (!guard.ok) return NextResponse.json(guard.body, { status: guard.status });

  const perfil = await getSessionPerfil();
  if (!perfil) {
    return NextResponse.json({ codigo: "unauthorized", error: "unauthorized", mensaje: "Sesión ausente o inválida.", message: "Sesión ausente o inválida." }, { status: 401 });
  }
  if (perfil.rol !== "admin") {
    return NextResponse.json({ codigo: "forbidden", error: "forbidden", mensaje: "Solo admin puede ver el detalle de OTs.", message: "Solo admin puede ver el detalle de OTs." }, { status: 403 });
  }

  const { id } = await params;
  const ot = getOtDetalleMock(id);
  if (!ot) {
    return NextResponse.json({ codigo: "no_encontrado", error: "no_encontrado", mensaje: "OT no encontrada.", message: "OT no encontrada." }, { status: 404 });
  }
  return NextResponse.json(ot, { status: 200 });
}

export async function POST(request: Request, { params }: Context) {
  const guard = getOtsModeGuard();
  if (!guard.ok) return NextResponse.json(guard.body, { status: guard.status });

  const perfil = await getSessionPerfil();
  if (!perfil) {
    return NextResponse.json({ codigo: "unauthorized", error: "unauthorized", mensaje: "Sesión ausente o inválida.", message: "Sesión ausente o inválida." }, { status: 401 });
  }
  if (perfil.rol !== "admin") {
    return NextResponse.json({ codigo: "forbidden", error: "forbidden", mensaje: "Solo admin puede ejecutar transiciones.", message: "Solo admin puede ejecutar transiciones." }, { status: 403 });
  }

  const { id } = await params;
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ codigo: "bad_request", error: "bad_request", mensaje: "Body JSON inválido.", message: "Body JSON inválido." }, { status: 400 });
  }
  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    return NextResponse.json({ codigo: "bad_request", error: "bad_request", mensaje: "Se espera un objeto JSON.", message: "Se espera un objeto JSON." }, { status: 400 });
  }
  const input = rawBody as TransicionarInput;

  const result = transicionarOtMock(id, input);
  if (!result.ok) {
    return NextResponse.json(
      {
        codigo: result.error,
        error: result.error,
        mensaje: result.message,
        message: result.message,
        estado_actual: result.estado_actual,
      },
      { status: result.status }
    );
  }
  return NextResponse.json(result.ot, { status: 200 });
}
