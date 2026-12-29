import { NextResponse } from "next/server";
import { getApiBaseUrl, getApiMode } from "./config";

export function checkRemoteModeError(): NextResponse | null {
  if (getApiMode() !== "remote") {
    return null;
  }

  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    return NextResponse.json(
      {
        error: "backend_no_disponible",
        message:
          "API_MODE está en 'remote' pero falta configurar API_BASE_URL.",
      },
      { status: 503 }
    );
  }

  return NextResponse.json(
    {
      error: "remote_no_implementado",
      message: `API_MODE está en 'remote' (${baseUrl}), pero el adaptador hacia Java aún no está implementado.`,
    },
    { status: 501 }
  );
}