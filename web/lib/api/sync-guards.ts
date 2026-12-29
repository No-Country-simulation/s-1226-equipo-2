import { NextResponse } from "next/server";
import { checkRemoteModeError } from "@/lib/api/mode-guard";
import { getSessionPerfil, type Perfil } from "@/lib/auth/session";

export async function autorizarSync(): Promise<
  { ok: true; perfil: Perfil } | { ok: false; response: NextResponse }
> {
  const remote = checkRemoteModeError();
  if (remote) return { ok: false, response: remote };

  const perfil = await getSessionPerfil();
  if (!perfil) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "unauthorized", message: "Sesión ausente o inválida." },
        { status: 401 }
      ),
    };
  }
  if (perfil.rol !== "tecnico") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "forbidden", message: "Solo el técnico puede consultar la cola de sincronización." },
        { status: 403 }
      ),
    };
  }
  return { ok: true, perfil };
}
