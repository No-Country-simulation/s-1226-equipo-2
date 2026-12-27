export type SyncEstado =
  | "guardado_local"
  | "pendiente"
  | "sincronizando"
  | "sincronizado"
  | "error";

export type TipoCambioSync = "transicion" | "evidencia" | "conformidad";

export type ConflictoSync = {
  error: "estado_conflicto";
  estado_esperado: string;
  estado_actual: string;
  mensaje: string;
};

export type CambioSync = {
  id: string;
  ot_id: string;
  ot_codigo: string;
  tipo: TipoCambioSync;
  descripcion: string;
  estado_esperado: string | null;
  estado_actual_servidor: string | null;
  payload_local: Record<string, unknown> | null;
  critico: boolean;
  estado: SyncEstado;
  error_mensaje: string | null;
  conflicto: ConflictoSync | null;
  revisado: boolean;
  actualizado_en: string;
};

export type ResumenSync = {
  total: number;
  pendientes: number;
  errores: number;
  criticos_pendientes: number;
  estado_agregado: SyncEstado;
};

export type ListaCambiosSync = {
  items: CambioSync[];
  resumen: ResumenSync;
};
