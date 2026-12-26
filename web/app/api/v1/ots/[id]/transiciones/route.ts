import { checkRemoteModeError } from "@/lib/api/mode-guard";
import { mockResponse, unauthorizedResponse } from "@/lib/api/ots-tecnico-http";
import { transicionarOtMock } from "@/lib/api/ots-tecnico-mock";
import type { TransicionInput } from "@/lib/api/ots-tecnico-client";
import { getSessionPerfil } from "@/lib/auth/session";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Context) {
  const guard = checkRemoteModeError();
  if (guard) return guard;

  const perfil = await getSessionPerfil();
  if (!perfil) return unauthorizedResponse();

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    rawBody = null;
  }

  const { id } = await params;
  return mockResponse(
    transicionarOtMock(
      id,
      perfil,
      request.headers.get("Idempotency-Key"),
      rawBody as TransicionInput | null
    )
  );
}
