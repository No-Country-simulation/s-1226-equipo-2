"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Rol } from "@/lib/auth/session";

type Props = {
  title: string;
  subtitle: string;
  expectedRole: Rol;
  alternateHref: string;
  alternateLabel: string;
};

export function LoginForm({ title, subtitle, expectedRole, alternateHref, alternateLabel }: Props) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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

  return (
    <div className="rounded-2xl border border-ff-border bg-ff-surface p-6 shadow-sm">
      <div className="mb-6 space-y-2">
        <p className="font-ff-data text-xs uppercase tracking-widest text-ff-primary">FieldFlow</p>
        <h1 className="text-2xl font-semibold text-ff-text">{title}</h1>
        <p className="text-sm text-ff-text-muted">{subtitle}</p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <label className="block space-y-1">
          <span className="text-sm font-medium text-ff-text">Correo</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-ff-border bg-white px-3 py-2 text-sm text-ff-text outline-none ring-ff-primary focus:ring-2"
            placeholder="usuario@fieldflow.demo"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-sm font-medium text-ff-text">Contraseña</span>
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-ff-border bg-white px-3 py-2 text-sm text-ff-text outline-none ring-ff-primary focus:ring-2"
            placeholder="••••••••"
          />
        </label>

        {error ? (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-ff-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-ff-primary-hover disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading ? "Ingresando..." : "Ingresar"}
        </button>
      </form>

      <div className="mt-4 text-center">
        <a href={alternateHref} className="text-sm text-ff-primary underline-offset-2 hover:underline">
          {alternateLabel}
        </a>
      </div>
    </div>
  );
}
