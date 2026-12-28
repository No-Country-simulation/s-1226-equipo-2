import { NextResponse } from "next/server";
import type { MockResult } from "./ots-tecnico-mock";

export function mockResponse<T>(result: MockResult<T>): NextResponse {
  return NextResponse.json(result.ok ? result.data : result.body, {
    status: result.status,
  });
}

export function unauthorizedResponse(): NextResponse {
  return NextResponse.json(
    {
      codigo: "unauthorized",
      error: "unauthorized",
      mensaje: "Sesión ausente o inválida.",
      message: "Sesión ausente o inválida.",
    },
    { status: 401 }
  );
}

export function forbiddenResponse(mensaje: string): NextResponse {
  return NextResponse.json(
    {
      codigo: "prohibido",
      error: "prohibido",
      mensaje,
      message: mensaje,
    },
    { status: 403 }
  );
}
