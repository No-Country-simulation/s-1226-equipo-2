import { NextResponse } from "next/server";
import { getApiBaseUrl, getApiMode } from "@/lib/api/config";
import { loadSeedData } from "@/lib/api/seed-loader";
import { applySessionCookie, isPerfil, type Perfil } from "@/lib/auth/session";

type LoginBody = {
  email?: unknown;
  password?: unknown;
};

function badRequest(message: string) {
  return NextResponse.json({ error: "bad_request", message }, { status: 400 });
}

function unauthorized() {
  return NextResponse.json(
    { error: "unauthorized", message: "Credenciales inválidas." },
    { status: 401 }
  );
}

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

export async function POST(request: Request) {
  const remoteError = remoteNotReady();
  if (remoteError) return remoteError;

  let body: LoginBody;
  try {
    body = (await request.json()) as LoginBody;
  } catch {
    return badRequest("Body JSON inválido.");
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) {
    return badRequest("email y password son requeridos.");
  }

  const seed = loadSeedData();
  const user = (seed.usuarios as Array<Record<string, unknown>>).find((u) => {
    const uEmail = typeof u.email === "string" ? u.email.toLowerCase() : "";
    const uPassword = typeof u.password === "string" ? u.password : "";
    return uEmail === email && uPassword === password;
  });

  if (!user || !isPerfil(user.perfil)) {
    return unauthorized();
  }

  const perfil = user.perfil as Perfil;
  try {
    // Creamos la respuesta y seteamos cookie httpOnly en la misma respuesta.
    const response = NextResponse.json({ perfil, expires_at: null as string | null }, { status: 200 });
    const { expiresAt } = applySessionCookie(response, perfil);
    // Actualizamos expires_at informativo en el body manteniendo la cookie seteada.
    const bodyOut = { perfil, expires_at: expiresAt };
    response.headers.set("content-type", "application/json");
    // Reescribir body: NextResponse no permite mutar body; crear nueva y copiar cookies.
    const finalResponse = NextResponse.json(bodyOut, { status: 200 });
    for (const c of response.cookies.getAll()) {
      finalResponse.cookies.set(c);
    }
    return finalResponse;
  } catch (err) {
    const message = err instanceof Error ? err.message : "No se pudo crear la sesión.";
    return NextResponse.json(
      { error: "config_error", message },
      { status: 500 }
    );
  }
}
