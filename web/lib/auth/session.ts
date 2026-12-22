import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import type { NextResponse } from "next/server";

export const SESSION_COOKIE_NAME = "fieldflow_session";
const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 horas (demo)

export type Rol = "admin" | "tecnico";

export type Perfil = {
  id: string;
  nombre: string;
  rol: Rol;
  telefono: string | null;
};

export type SessionPayload = {
  perfil: Perfil;
  exp: number; // unix seconds
};

type SessionCookieStore = {
  get(name: string): { value: string } | undefined;
  set(options: {
    name: string;
    value: string;
    httpOnly: boolean;
    sameSite: "lax" | "strict" | "none";
    secure: boolean;
    path: string;
    maxAge?: number;
    expires?: Date;
  }): void;
};

function getSecret(): string | null {
  const secret = process.env.FF_SESSION_SECRET?.trim();
  return secret ? secret : null;
}

function base64urlEncode(input: string): string {
  return Buffer.from(input, "utf8").toString("base64url");
}

function base64urlDecode(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

function sign(data: string, secret: string): string {
  return createHmac("sha256", secret).update(data).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const aBuf = Buffer.from(a);
  const bBuf = Buffer.from(b);
  if (aBuf.length !== bBuf.length) return false;
  return timingSafeEqual(aBuf, bBuf);
}

export function isPerfil(value: unknown): value is Perfil {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.nombre === "string" &&
    (v.rol === "admin" || v.rol === "tecnico") &&
    (typeof v.telefono === "string" || v.telefono === null)
  );
}

export function encodeSession(perfil: Perfil, nowMs = Date.now()): { token: string; expiresAt: string } {
  const secret = getSecret();
  if (!secret) {
    throw new Error("FF_SESSION_SECRET no configurado");
  }
  const exp = Math.floor(nowMs / 1000) + SESSION_TTL_SECONDS;
  const payload: SessionPayload = { perfil, exp };
  const data = base64urlEncode(JSON.stringify(payload));
  const signature = sign(data, secret);
  return {
    token: `${data}.${signature}`,
    expiresAt: new Date(exp * 1000).toISOString(),
  };
}

export function decodeSession(token: string | undefined | null): SessionPayload | null {
  const secret = getSecret();
  if (!secret || !token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, signature] = parts;
  if (!data || !signature) return null;
  const expected = sign(data, secret);
  if (!safeEqual(signature, expected)) return null;
  try {
    const parsed = JSON.parse(base64urlDecode(data)) as unknown;
    if (!parsed || typeof parsed !== "object") return null;
    const payload = parsed as Record<string, unknown>;
    if (typeof payload.exp !== "number" || !isPerfil(payload.perfil)) return null;
    if (payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return { perfil: payload.perfil, exp: payload.exp };
  } catch {
    return null;
  }
}

async function cookieStore(): Promise<SessionCookieStore> {
  // next/headers cookies() es async en Next 15+.
  return (await cookies()) as unknown as SessionCookieStore;
}

export function sessionCookieOptions() {
  return {
    httpOnly: true as const,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

export async function getSession(): Promise<SessionPayload | null> {
  // Fuerza contexto de request antes de usar Date.now() (cacheComponents).
  await connection();
  const store = await cookieStore();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  return decodeSession(token);
}

export async function getSessionPerfil(): Promise<Perfil | null> {
  const session = await getSession();
  return session?.perfil ?? null;
}

export async function setSessionCookie(perfil: Perfil): Promise<{ expiresAt: string }> {
  const { token, expiresAt } = encodeSession(perfil);
  const store = await cookieStore();
  store.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    ...sessionCookieOptions(),
  });
  return { expiresAt };
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookieStore();
  store.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });
}

export function applySessionCookie(response: NextResponse, perfil: Perfil): { expiresAt: string } {
  const { token, expiresAt } = encodeSession(perfil);
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    ...sessionCookieOptions(),
  });
  return { expiresAt };
}

export function applyClearedSessionCookie(response: NextResponse): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });
}

export function getLoginPathForRol(rol: Rol): string {
  return rol === "admin" ? "/admin/login" : "/login";
}

export function getHomePathForRol(rol: Rol): string {
  return rol === "admin" ? "/admin" : "/tecnico";
}
