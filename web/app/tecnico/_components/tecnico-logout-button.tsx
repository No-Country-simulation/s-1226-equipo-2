"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSyncGuard } from "@/app/tecnico/_components/sync-provider";

export function TecnicoLogoutButton() {
  const router = useRouter();
  const { confirmarSalida } = useSyncGuard();
  const [loading, setLoading] = useState(false);

  async function onLogout() {
    const permitido = await confirmarSalida("cerrar sesión");
    if (!permitido) return;
    setLoading(true);
    try {
      await fetch("/api/v1/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={onLogout}
      disabled={loading}
      className="rounded-lg border border-ff-border bg-white px-3 py-1.5 text-sm text-ff-text hover:bg-ff-bg disabled:opacity-70"
    >
      {loading ? "Saliendo..." : "Cerrar sesión"}
    </button>
  );
}
