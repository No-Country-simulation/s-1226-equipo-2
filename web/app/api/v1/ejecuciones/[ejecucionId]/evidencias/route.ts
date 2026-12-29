import { NextResponse } from "next/server";
import { checkRemoteModeError } from "@/lib/api/mode-guard";
import { mockResponse, unauthorizedResponse } from "@/lib/api/ots-tecnico-http";
import { subirEvidenciaMock } from "@/lib/api/ots-tecnico-mock";
import { getSessionPerfil } from "@/lib/auth/session";

type Context = { params: Promise<{ ejecucionId: string }> };

export async function POST(request: Request, { params }: Context) {
  const guard = checkRemoteModeError();
  if (guard) return guard;

  const perfil = await getSessionPerfil();
  if (!perfil) return unauthorizedResponse();

  const { ejecucionId } = await params;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      {
        codigo: "bad_request",
        error: "bad_request",
        mensaje: "Se espera body multipart/form-data.",
        message: "Se espera body multipart/form-data.",
      },
      { status: 400 }
    );
  }

  const archivoRaw = formData.get("archivo");
  const archivo =
    archivoRaw instanceof File
      ? { nombre: archivoRaw.name, mimeType: archivoRaw.type, bytes: archivoRaw.size }
      : null;
  const capturadaRaw = formData.get("capturada_en");
  const capturadaEn =
    typeof capturadaRaw === "string" && capturadaRaw.trim() ? capturadaRaw.trim() : null;

  return mockResponse(
    subirEvidenciaMock(
      ejecucionId,
      perfil,
      request.headers.get("Idempotency-Key"),
      { archivo, capturadaEn }
    )
  );
}
