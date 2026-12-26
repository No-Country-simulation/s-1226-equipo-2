import { checkRemoteModeError } from "@/lib/api/mode-guard";
import { mockResponse, unauthorizedResponse } from "@/lib/api/ots-tecnico-http";
import { obtenerOtMock } from "@/lib/api/ots-tecnico-mock";
import { getSessionPerfil } from "@/lib/auth/session";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const guard = checkRemoteModeError();
  if (guard) return guard;

  const perfil = await getSessionPerfil();
  if (!perfil) return unauthorizedResponse();

  const { id } = await params;
  return mockResponse(obtenerOtMock(id, perfil));
}
