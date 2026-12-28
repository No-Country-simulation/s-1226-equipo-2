import { NextResponse } from "next/server";
import { checkRemoteModeError } from "@/lib/api/mode-guard";
import {
  getOtsModeGuard,
  getOtDetalleMock,
  transicionarOtMock as transicionarOtAdminMock,
  type TransicionarInput as TransicionAdminInput,
} from "@/lib/api/ots";
import {
  mockResponse,
  unauthorizedResponse,
} from "@/lib/api/ots-tecnico-http";
import { transicionarOtMock as transicionarOtTecnicoMock } from "@/lib/api/ots-tecnico-mock";
import type { TransicionInput as TransicionTecnicoInput } from "@/lib/api/ots-tecnico-client";
import { getSessionPerfil } from "@/lib/auth/session";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const guard = getOtsModeGuard();
  if (!guard.ok) {
    return NextResponse.json(guard.body, { status: guard.status });
  }

  const perfil = await getSessionPerfil();
  if (!perfil) {
    return NextResponse.json(
      {
        codigo: "unauthorized",
        error: "unauthorized",
        mensaje: "Sesión ausente o inválida",
      },
      { status: 401 },
    );
  }

  if (perfil.rol !== "admin") {
    return NextResponse.json(
      {
        codigo: "forbidden",
        error: "forbidden",
        mensaje: "Solo admin puede ver el detalle por esta ruta",
      },
      { status: 403 },
    );
  }

  const { id } = await params;
  const ot = getOtDetalleMock(id);
  if (!ot) {
    return NextResponse.json(
      {
        codigo: "no_encontrado",
        error: "no_encontrado",
        mensaje: "OT no encontrada.",
      },
      { status: 404 },
    );
  }

  return NextResponse.json(ot, { status: 200 });
}

export async function POST(request: Request, { params }: Context) {
  const perfil = await getSessionPerfil();
  if (!perfil) {
    return unauthorizedResponse();
  }

  const { id } = await params;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    rawBody = null;
  }

  // Flujo técnico (feat-ots-tecnico)
  if (perfil.rol === "tecnico") {
    const guard = checkRemoteModeError();
    if (guard) return guard;

    return mockResponse(
      transicionarOtTecnicoMock(
        id,
        perfil,
        request.headers.get("Idempotency-Key"),
        rawBody as TransicionTecnicoInput | null,
      ),
    );
  }

  // Flujo admin (develop)
  if (perfil.rol === "admin") {
    const guard = getOtsModeGuard();
    if (!guard.ok) {
      return NextResponse.json(guard.body, { status: guard.status });
    }

    if (rawBody === null) {
      return NextResponse.json(
        {
          codigo: "bad_request",
          error: "bad_request",
          mensaje: "Body JSON inválido.",
        },
        { status: 400 },
      );
    }

    if (typeof rawBody !== "object" || Array.isArray(rawBody)) {
      return NextResponse.json(
        {
          codigo: "bad_request",
          error: "bad_request",
          mensaje: "Se espera un objeto JSON.",
        },
        { status: 400 },
      );
    }

    const input = rawBody as TransicionAdminInput;
    const result = transicionarOtAdminMock(id, input);
    if (!result.ok) {
      return NextResponse.json(
        {
          codigo: result.error,
          error: result.error,
          mensaje: result.message,
          estado_actual: result.estado_actual,
        },
        { status: result.status },
      );
    }

    return NextResponse.json(result.ot, { status: 200 });
  }

  return NextResponse.json(
    {
      codigo: "forbidden",
      error: "forbidden",
      mensaje: "Rol no autorizado para ejecutar transiciones.",
    },
    { status: 403 },
  );
}
