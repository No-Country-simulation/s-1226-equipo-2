import { checkRemoteModeError } from "@/lib/api/mode-guard";
import { mockResponse, unauthorizedResponse } from "@/lib/api/ots-tecnico-http";
import { historialEquipoMock } from "@/lib/api/ots-tecnico-mock";
import { getSessionPerfil } from "@/lib/auth/session";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context) {
  const guard = checkRemoteModeError();
  if (guard) return guard;

  const perfil = await getSessionPerfil();
  if (!perfil) return unauthorizedResponse();

  const paramsUrl = new URL(request.url).searchParams;
  const { id } = await params;
  return mockResponse(
    historialEquipoMock(id, {
      page: paramsUrl.get("page"),
      page_size: paramsUrl.get("page_size"),
    })
  );
}
