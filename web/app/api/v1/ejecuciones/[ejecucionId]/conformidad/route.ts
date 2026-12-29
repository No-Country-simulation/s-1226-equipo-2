import { checkRemoteModeError } from "@/lib/api/mode-guard";
import type { ConformidadRequest } from "@/lib/api/openapi-types";
import { mockResponse, unauthorizedResponse } from "@/lib/api/ots-tecnico-http";
import { registrarConformidadMock } from "@/lib/api/ots-tecnico-mock";
import { getSessionPerfil } from "@/lib/auth/session";

type Context = { params: Promise<{ ejecucionId: string }> };

export async function POST(request: Request, { params }: Context) {
  const guard = checkRemoteModeError();
  if (guard) return guard;

  const perfil = await getSessionPerfil();
  if (!perfil) return unauthorizedResponse();

  const { ejecucionId } = await params;

  let body: ConformidadRequest | null = null;
  try {
    const parsed: unknown = await request.json();
    if (parsed && typeof parsed === "object") {
      body = parsed as ConformidadRequest;
    }
  } catch {
    body = null;
  }

  return mockResponse(
    registrarConformidadMock(
      ejecucionId,
      perfil,
      request.headers.get("Idempotency-Key"),
      body
    )
  );
}
