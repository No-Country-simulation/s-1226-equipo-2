import { NextResponse } from "next/server";
import { getApiBaseUrl, getApiMode } from "@/lib/api/config";
import { applyClearedSessionCookie, getSession } from "@/lib/auth/session";

function remoteNotReady(): NextResponse | null {
  if (getApiMode() !== "remote") return null;
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    return NextResponse.json(
      {
        error: "backend_no_disponible",
        message: "API_MODE está en 'remote' pero falta configurar API_BASE_URL.",
      },
      { status: 503 }
    );
  }
  return NextResponse.json(
    {
      error: "remote_no_implementado",
      message: `API_MODE está en 'remote' (${baseUrl}), pero la integración de auth con el backend Java aún no está implementada en esta PWA.`,
    },
    { status: 501 }
  );
}

export async function POST() {
  const remoteError = remoteNotReady();
  if (remoteError) return remoteError;

  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { error: "unauthorized", message: "Sesión ausente o inválida." },
      { status: 401 }
    );
  }

  const response = new NextResponse(null, { status: 204 });
  applyClearedSessionCookie(response);
  return response;
}
