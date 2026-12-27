"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { useSyncGuard } from "@/app/tecnico/_components/sync-provider";
import { COLOR_SYNC, ETIQUETA_SYNC } from "@/lib/sync-ui";

export function SyncIndicator() {
  const router = useRouter();
  const { resumen, confirmarSalida } = useSyncGuard();
  const estado = resumen?.estado_agregado ?? "sincronizado";
  const color = COLOR_SYNC[estado];

  async function onClick(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    const permitido = await confirmarSalida("abrir el panel de sincronización");
    if (permitido) router.push("/tecnico/sync");
  }

  return (
    <Link
      href="/tecnico/sync"
      onClick={onClick}
      aria-label="Abrir panel de sincronización"
      className={`inline-flex items-center gap-1.5 rounded-lg border border-ff-border bg-ff-bg px-2.5 py-1.5 text-xs font-medium ${color.texto}`}
    >
      <span className={`h-2.5 w-2.5 rounded-full ${color.punto}`} />
      <span>Sync: {ETIQUETA_SYNC[estado]}</span>
    </Link>
  );
}
