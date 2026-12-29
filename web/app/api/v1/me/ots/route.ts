import { checkRemoteModeError } from "@/lib/api/mode-guard";
import { listarMisOtsMock } from "@/lib/api/ots-tecnico-mock";
import {
  forbiddenResponse,
  mockResponse,
  unauthorizedResponse,
} from "@/lib/api/ots-tecnico-http";
import { getSessionPerfil } from "@/lib/auth/session";

export async function GET(request: Request) {
  const guard = checkRemoteModeError();
  if (guard) return guard;

  const perfil = await getSessionPerfil();
  if (!perfil) return unauthorizedResponse();
  if (perfil.rol !== "tecnico") {
    return forbiddenResponse("Solo el técnico puede consultar /me/ots.");
  }

  const params = new URL(request.url).searchParams;
  return mockResponse(
    listarMisOtsMock(perfil.id, {
      desde: params.get("desde"),
      hasta: params.get("hasta"),
      estado: params.get("estado"),
      page: params.get("page"),
      page_size: params.get("page_size"),
    })
  );
}
