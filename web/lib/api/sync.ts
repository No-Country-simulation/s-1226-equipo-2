import "server-only";

import { getOtDetalleMock } from "@/lib/api/ots";
import { loadSeedData } from "@/lib/api/seed-loader";
import type {
  CambioSync,
  ConflictoSync,
  ListaCambiosSync,
  ResumenSync,
  SyncEstado,
  TipoCambioSync,
} from "@/lib/sync-types";
import type { Perfil } from "@/lib/auth/session";

type StoredCambioSync = {
  id: string;
  ot_id: string;
  ot_codigo: string;
  tipo: TipoCambioSync;
  descripcion: string;
  estado_esperado: string | null;
  estado_remoto_simulado: string | null;
  payload_local: Record<string, unknown> | null;
  critico: boolean;
  estado: SyncEstado;
  error_mensaje: string | null;
  conflicto: ConflictoSync | null;
  revisado: boolean;
  actualizado_en: string;
};

const OT_601 = "00000000-0000-0000-0000-000000000601";
const OT_602 = "00000000-0000-0000-0000-000000000602";
const OT_603 = "00000000-0000-0000-0000-000000000603";
export const CAMBIO_CONFLICTO_ID = "cambio-conflicto-601";

function mensajeConflicto(estadoEsperado: string, estadoActual: string): string {
  return `estado_esperado=${estadoEsperado} no coincide con estado actual=${estadoActual}. Revisá la OT antes de reintentar; tu cambio local se conservó.`;
}

function crearConflicto(estadoEsperado: string, estadoActual: string): ConflictoSync {
  return {
    error: "estado_conflicto",
    estado_esperado: estadoEsperado,
    estado_actual: estadoActual,
    mensaje: mensajeConflicto(estadoEsperado, estadoActual),
  };
}

function now(): string {
  return new Date().toISOString();
}

function colaInicial(): StoredCambioSync[] {
  const ts = now();
  return [
    {
      id: "cambio-transicion-601",
      ot_id: OT_601,
      ot_codigo: "OT-2026-0001",
      tipo: "transicion",
      descripcion: "Iniciar viaje (iniciar_viaje)",
      estado_esperado: "asignada",
      estado_remoto_simulado: null,
      payload_local: { evento: "iniciar_viaje", estado_esperado: "asignada" },
      critico: true,
      estado: "pendiente",
      error_mensaje: null,
      conflicto: null,
      revisado: false,
      actualizado_en: ts,
    },
    {
      id: "cambio-evidencia-601",
      ot_id: OT_601,
      ot_codigo: "OT-2026-0001",
      tipo: "evidencia",
      descripcion: "Foto de tablero eléctrico (evidencia-01.png)",
      estado_esperado: null,
      estado_remoto_simulado: null,
      payload_local: {
        nombre_archivo: "evidencia-01.png",
        mime_type: "image/png",
        tamano_bytes: 245760,
      },
      critico: true,
      estado: "error",
      error_mensaje: "Fallo de red al subir la evidencia. Reintenta cuando recuperes conectividad.",
      conflicto: null,
      revisado: false,
      actualizado_en: ts,
    },
    {
      id: CAMBIO_CONFLICTO_ID,
      ot_id: OT_601,
      ot_codigo: "OT-2026-0001",
      tipo: "transicion",
      descripcion: "Completar trabajo (completar_trabajo)",
      estado_esperado: "asignada",
      // Avance remoto simulado para provocar un 409 determinista en la demo.
      estado_remoto_simulado: "en_camino",
      payload_local: {
        evento: "completar_trabajo",
        notas: "Intervención completada; tablero revisado y probado.",
      },
      critico: true,
      estado: "error",
      error_mensaje: null,
      conflicto: crearConflicto("asignada", "en_camino"),
      revisado: false,
      actualizado_en: ts,
    },
    {
      id: "cambio-conformidad-603",
      ot_id: OT_603,
      ot_codigo: "OT-2026-0009",
      tipo: "conformidad",
      descripcion: "Registro de conformidad (firma pendiente)",
      estado_esperado: null,
      estado_remoto_simulado: null,
      payload_local: { firmante_nombre: "Lucía Pardo", resultado: "conforme" },
      critico: false,
      estado: "guardado_local",
      error_mensaje: null,
      conflicto: null,
      revisado: false,
      actualizado_en: ts,
    },
    {
      id: "cambio-evidencia-602",
      ot_id: OT_602,
      ot_codigo: "OT-2026-0002",
      tipo: "evidencia",
      descripcion: "Foto antes/después (evidencia-02.png)",
      estado_esperado: null,
      estado_remoto_simulado: null,
      payload_local: { nombre_archivo: "evidencia-02.png", mime_type: "image/png", tamano_bytes: 184320 },
      critico: true,
      estado: "pendiente",
      error_mensaje: null,
      conflicto: null,
      revisado: false,
      actualizado_en: ts,
    },
  ];
}

const cola: StoredCambioSync[] = colaInicial();

function ownerByOt(): Map<string, string> {
  const seed = loadSeedData();
  const owners = new Map<string, string>();
  for (const a of seed.asignaciones) {
    if (a.activa === true && a.es_dueno === true) {
      owners.set(String(a.ot_id), String(a.tecnico_id));
    }
  }
  return owners;
}

function estadoServidor(item: StoredCambioSync): string | null {
  return item.estado_remoto_simulado ?? getOtDetalleMock(item.ot_id)?.estado ?? null;
}

function aPublico(item: StoredCambioSync): CambioSync {
  return {
    id: item.id,
    ot_id: item.ot_id,
    ot_codigo: item.ot_codigo,
    tipo: item.tipo,
    descripcion: item.descripcion,
    estado_esperado: item.estado_esperado,
    estado_actual_servidor: estadoServidor(item),
    payload_local: item.payload_local ? structuredClone(item.payload_local) : null,
    critico: item.critico,
    estado: item.estado,
    error_mensaje: item.error_mensaje,
    conflicto: item.conflicto ? { ...item.conflicto } : null,
    revisado: item.revisado,
    actualizado_en: item.actualizado_en,
  };
}

function calcularResumen(items: CambioSync[]): ResumenSync {
  const pendientes = items.filter((c) =>
    c.estado === "guardado_local" || c.estado === "pendiente" || c.estado === "sincronizando"
  ).length;
  const errores = items.filter((c) => c.estado === "error").length;
  const criticos_pendientes = items.filter((c) => c.critico && c.estado !== "sincronizado").length;
  let estado_agregado: SyncEstado = "sincronizado";
  if (errores > 0) estado_agregado = "error";
  else if (items.some((c) => c.estado === "sincronizando")) estado_agregado = "sincronizando";
  else if (pendientes > 0) estado_agregado = "pendiente";
  return { total: items.length, pendientes, errores, criticos_pendientes, estado_agregado };
}

export function listarCambiosSyncMock(perfil: Perfil): ListaCambiosSync {
  const owners = ownerByOt();
  const items = cola
    .filter((c) => owners.get(c.ot_id) === perfil.id)
    .map(aPublico);
  return { items, resumen: calcularResumen(items) };
}

export type ReintentarCambioSyncResultado =
  | { ok: true; id: string; estado: SyncEstado; cambio: CambioSync }
  | { ok: false; status: 404; error: "no_encontrado"; message: string }
  | {
      ok: false;
      status: 409;
      error: "estado_conflicto";
      message: string;
      estado_actual: string;
      id: string;
      cambio: CambioSync;
    };

export function reintentarCambioSyncMock(id: string, perfil: Perfil): ReintentarCambioSyncResultado {
  const owners = ownerByOt();
  const item = cola.find((c) => c.id === id && owners.get(c.ot_id) === perfil.id);
  if (!item) {
    return { ok: false, status: 404, error: "no_encontrado", message: "Cambio de sincronización no encontrado." };
  }

  const estadoActual = estadoServidor(item);
  if (item.conflicto && !item.revisado) {
    const estado_actual = estadoActual ?? item.conflicto.estado_actual;
    const estado_esperado = item.estado_esperado ?? item.conflicto.estado_esperado;
    item.estado = "error";
    item.conflicto = crearConflicto(estado_esperado, estado_actual);
    item.error_mensaje = null;
    item.actualizado_en = now();
    const cambio = aPublico(item);
    return {
      ok: false,
      status: 409,
      error: "estado_conflicto",
      message: item.conflicto.mensaje,
      estado_actual,
      id: item.id,
      cambio,
    };
  }

  item.estado = "sincronizado";
  item.conflicto = null;
  item.error_mensaje = null;
  item.revisado = false;
  item.actualizado_en = now();
  return { ok: true, id: item.id, estado: item.estado, cambio: aPublico(item) };
}

export function refrescarConflictoSyncMock(id: string, perfil: Perfil): CambioSync | null {
  const owners = ownerByOt();
  const item = cola.find((c) => c.id === id && owners.get(c.ot_id) === perfil.id);
  if (!item || !item.conflicto) return null;
  const estadoActual = estadoServidor(item) ?? item.conflicto.estado_actual;
  const estadoEsperado = item.estado_esperado ?? item.conflicto.estado_esperado;
  item.conflicto = crearConflicto(estadoEsperado, estadoActual);
  item.revisado = true;
  item.actualizado_en = now();
  return aPublico(item);
}

export function simularConflicto409Mock(perfil: Perfil): CambioSync | null {
  const owners = ownerByOt();
  const item = cola.find((c) => c.id === CAMBIO_CONFLICTO_ID && owners.get(c.ot_id) === perfil.id);
  if (!item) return null;
  const estadoActual = estadoServidor(item) ?? "en_camino";
  const estadoEsperado = item.estado_esperado ?? "asignada";
  item.estado = "error";
  item.conflicto = crearConflicto(estadoEsperado, estadoActual);
  item.error_mensaje = null;
  item.revisado = false;
  item.actualizado_en = now();
  return aPublico(item);
}
