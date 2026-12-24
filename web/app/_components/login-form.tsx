"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Rol } from "@/lib/auth/session";

type Props = {
  title: string;
  subtitle?: string;
  expectedRole: Rol;
  alternateHref: string;
  alternateLabel: string;
  emailPlaceholder?: string;
  brand?: "tecnico" | "admin";
};

function BrandMark({ size = 56, iconSize = 28, radius = 16 }: { size?: number; iconSize?: number; radius?: number }) {
  return (
    <div
      className="flex items-center justify-center bg-ff-primary"
      style={{ width: size, height: size, borderRadius: radius }}
      aria-hidden="true"
    >
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 24 24"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
        <path d="m9 10 2 2 4-4" />
      </svg>
    </div>
  );
}

function EyeIcon({ off }: { off: boolean }) {
  if (off) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
        <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
        <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
        <path d="m2 2 20 20" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" x2="12" y1="8" y2="12" />
      <line x1="12" x2="12.01" y1="16" y2="16" />
    </svg>
  );
}

function ShieldCheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export function LoginForm({
  title,
  subtitle,
  expectedRole,
  alternateHref,
  alternateLabel,
  emailPlaceholder = "usuario@fieldflow.demo",
  brand = "tecnico",
}: Props) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = (await res.json().catch(() => null)) as
        | { perfil?: { rol?: Rol; nombre?: string }; error?: string; message?: string }
        | null;

      if (!res.ok) {
        setError(data?.message || "No se pudo iniciar sesión.");
        return;
      }

      const rol = data?.perfil?.rol;
      if (rol !== expectedRole) {
        // Sesión creada pero rol no corresponde a esta pantalla: cerrar y mostrar error claro.
        await fetch("/api/v1/auth/logout", { method: "POST" }).catch(() => undefined);
        setError(
          expectedRole === "admin"
            ? "Esta cuenta no tiene rol administrador."
            : "Esta cuenta no tiene rol técnico."
        );
        return;
      }

      router.replace(expectedRole === "admin" ? "/admin" : "/tecnico");
      router.refresh();
    } catch {
      setError("Error de conexión. Intenta nuevamente.");
    } finally {
      setLoading(false);
    }
  }

  const isAdmin = brand === "admin";

  return (
    <div
      className={[
        "w-full border border-ff-border bg-ff-surface",
        isAdmin ? "max-w-[440px] rounded-2xl p-8" : "rounded-2xl p-5",
      ].join(" ")}
      style={{ boxShadow: "0 1px 2px rgba(17,24,39,0.04)" }}
    >
      <div className={isAdmin ? "mb-[18px] space-y-[18px]" : "mb-4 space-y-4"}>
        <div className="space-y-1.5">
          <h1
            className={[
              "font-ff-sans font-bold text-ff-text",
              isAdmin ? "text-[28px] leading-[1.2]" : "text-[20px] leading-[1.25]",
            ].join(" ")}
          >
            {title}
          </h1>
          {subtitle ? (
            <p
              className={[
                "font-ff-sans text-ff-text-muted",
                isAdmin ? "text-[14px] leading-[1.5]" : "text-sm leading-[1.5]",
              ].join(" ")}
            >
              {subtitle}
            </p>
          ) : null}
        </div>
      </div>

      <form onSubmit={onSubmit} className={isAdmin ? "space-y-[18px]" : "space-y-4"}>
        <label className="block space-y-2">
          <span className="block font-ff-sans text-[13px] font-semibold text-ff-text">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-12 w-full rounded-[10px] border border-ff-border bg-white px-[14px] font-ff-sans text-[14px] text-ff-text outline-none placeholder:text-[#9CA3AF] focus:border-ff-primary focus:ring-2 focus:ring-ff-primary/15"
            placeholder={emailPlaceholder}
          />
        </label>

        <label className="block space-y-2">
          <span className="block font-ff-sans text-[13px] font-semibold text-ff-text">Contraseña</span>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-12 w-full rounded-[10px] border border-ff-border bg-white px-[14px] pr-11 font-ff-sans text-[14px] text-ff-text outline-none placeholder:text-[#9CA3AF] focus:border-ff-primary focus:ring-2 focus:ring-ff-primary/15"
              placeholder="••••••••"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ff-text-muted hover:text-ff-text"
              aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              aria-pressed={showPassword}
            >
              <EyeIcon off={!showPassword} />
            </button>
          </div>
        </label>

        {error ? (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-[10px] font-ff-sans text-[12px] leading-[1.4] text-[#DC2626]"
          >
            <AlertIcon />
            <span>{error}</span>
          </p>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className={[
            "flex w-full items-center justify-center rounded-[10px] bg-ff-primary px-4 font-ff-sans font-semibold text-white hover:bg-ff-primary-hover disabled:cursor-not-allowed disabled:opacity-70",
            isAdmin ? "h-[42px] text-[14px]" : "h-12 text-[15px] font-bold",
          ].join(" ")}
        >
          {loading ? "Ingresando..." : "Iniciar sesión"}
        </button>

        {isAdmin ? (
          <p className="text-center font-ff-sans text-[12px] text-ff-text-muted">Sesión segura por cookie</p>
        ) : null}
      </form>

      <div className="mt-4 text-center">
        <a href={alternateHref} className="font-ff-sans text-sm text-ff-primary underline-offset-2 hover:underline">
          {alternateLabel}
        </a>
      </div>
    </div>
  );
}

export function LoginBrand() {
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <BrandMark />
      <p className="font-ff-sans text-[28px] font-bold leading-none text-ff-text">FieldFlow</p>
      <p className="max-w-[320px] text-center font-ff-sans text-[13px] leading-[1.45] text-ff-text-muted">
        Gestión de órdenes de trabajo en campo
      </p>
    </div>
  );
}

export function SecureNote() {
  return (
    <div className="flex w-full items-center justify-center gap-2 font-ff-sans text-[12px] text-ff-text-muted">
      <ShieldCheckIcon />
      <span>Sesión segura por cookie</span>
    </div>
  );
}

export function AdminTopBar() {
  return (
    <header className="flex h-[72px] w-full items-center justify-between border-b border-ff-border bg-white px-10">
      <div className="flex items-center gap-[10px]">
        <BrandMark size={32} iconSize={16} radius={8} />
        <span className="font-ff-sans text-[20px] font-bold text-ff-text">FieldFlow Admin</span>
      </div>
      <p className="font-ff-sans text-[13px] text-ff-text-muted">Acceso para administradores</p>
    </header>
  );
}
