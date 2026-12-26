export const OT_ESTADOS = [
  "pendiente",
  "asignada",
  "reprogramada",
  "en_camino",
  "en_ejecucion",
  "pendiente_conformidad",
  "finalizada",
  "cancelada",
] as const;

export const PRIORIDADES = ["baja", "media", "alta", "critica"] as const;

export const ROLES = ["admin", "tecnico"] as const;

export const CONFORMIDAD_RESULTADOS = [
  "conforme",
  "conforme_con_observaciones",
  "no_conforme",
  "sin_firma",
] as const;

export const SYNC_ESTADOS = [
  "guardado_local",
  "enviando",
  "sincronizado",
  "error",
] as const;

export const CHECKLIST_ITEM_TIPOS = ["booleano", "texto", "numero"] as const;

export const TRANSICION_EVENTOS = [
  "iniciar_viaje",
  "iniciar_trabajo",
  "completar_trabajo",
  "rechazo_conformidad",
  "finalizar",
  "cierre_sin_firma",
  "asignar",
  "confirmar_agenda",
  "mover_agenda",
  "quitar_ultimo_tecnico",
  "reprogramar",
  "cancelar",
] as const;

export const TRANSICIONES_CAMPO = [
  "iniciar_viaje",
  "iniciar_trabajo",
  "completar_trabajo",
] as const;

export const TRANSICIONES_CAMPO_REGLA = {
  iniciar_viaje: { desde: "asignada", hacia: "en_camino" },
  iniciar_trabajo: { desde: "en_camino", hacia: "en_ejecucion" },
  completar_trabajo: { desde: "en_ejecucion", hacia: "pendiente_conformidad" },
} as const satisfies Record<TransicionCampoEvento, { desde: OtEstado; hacia: OtEstado }>;

export const TRANSICIONES_GESTION = [
  "rechazo_conformidad",
  "finalizar",
  "cierre_sin_firma",
  "asignar",
  "confirmar_agenda",
  "mover_agenda",
  "quitar_ultimo_tecnico",
  "reprogramar",
  "cancelar",
] as const;

export type Rol = (typeof ROLES)[number];
export type OtEstado = (typeof OT_ESTADOS)[number];
export type Prioridad = (typeof PRIORIDADES)[number];
export type ConformidadResultado = (typeof CONFORMIDAD_RESULTADOS)[number];
export type SyncEstado = (typeof SYNC_ESTADOS)[number];
export type ChecklistItemTipo = (typeof CHECKLIST_ITEM_TIPOS)[number];
export type TransicionEvento = (typeof TRANSICION_EVENTOS)[number];
export type TransicionCampoEvento = (typeof TRANSICIONES_CAMPO)[number];
export type TransicionGestionEvento = (typeof TRANSICIONES_GESTION)[number];

export type Perfil = {
  id: string;
  nombre: string;
  rol: Rol;
  telefono: string | null;
};

export type LoginRequest = {
  email: string;
  password: string;
};

export type LoginResponse = {
  perfil: Perfil;
  expires_at?: string | null;
};

export type ClienteRef = {
  id: string;
  nombre: string;
  contacto?: string | null;
  telefono?: string | null;
};

export type SedeRef = {
  id: string;
  nombre: string;
  direccion: string;
  referencia?: string | null;
  ciudad: string;
  zona_horaria?: string;
};

export type EquipoRef = {
  id: string;
  nombre: string;
  marca?: string | null;
  modelo?: string | null;
  numero_serie?: string | null;
  criticidad?: Prioridad;
};

export type TipoServicioRef = {
  id: string;
  codigo: string;
  nombre: string;
  duracion_estimada_min?: number;
  requiere_foto?: boolean;
  requiere_firma?: boolean;
};

export type Asignacion = {
  id: string;
  tecnico: Perfil;
  es_dueno: boolean;
  ventana_inicio: string;
  ventana_fin: string;
};

export type OtCrearRequest = {
  cliente_id: string;
  sede_id: string;
  equipo_id: string;
  tipo_servicio_id: string;
  prioridad: Prioridad;
  descripcion?: string | null;
  duracion_min?: number;
  ventana_inicio: string;
  ventana_fin: string;
  tecnico_id?: string;
};

export type OTResumen = {
  id: string;
  codigo: string;
  estado: OtEstado;
  prioridad: Prioridad;
  ventana_inicio: string;
  ventana_fin: string;
  cliente: ClienteRef;
  sede: SedeRef;
  equipo: EquipoRef;
  tipo_servicio: TipoServicioRef;
  sincronizado?: boolean;
  sync_estado?: SyncEstado;
};

export type ChecklistItem = {
  id: string;
  etiqueta: string;
  tipo: ChecklistItemTipo;
};

export type ChecklistRespuesta = ChecklistItem & {
  resultado?: string | null;
  valor?: number | null;
  observacion?: string | null;
  completado?: boolean;
};

export type Medicion = {
  nombre: string;
  valor: string;
  unidad?: string | null;
};

export type Evidencia = {
  id: string;
  ejecucion_id: string;
  storage_path: string;
  mime_type: string;
  subida_en: string;
  url_firmada?: string;
  ancho?: number | null;
  alto?: number | null;
  bytes?: number | null;
  capturada_en?: string | null;
};

export type ConformidadRequest = {
  resultado: ConformidadResultado;
  firmante_nombre?: string;
  firmante_cargo?: string;
  comentario?: string;
  firma_base64?: string;
};

export type Conformidad = {
  id: string;
  ejecucion_id: string;
  resultado: ConformidadResultado;
  registrada_en: string;
  firmante_nombre?: string | null;
  firmante_cargo?: string | null;
  comentario?: string | null;
  firma_url?: string | null;
};

export type Ejecucion = {
  id: string;
  ot_id: string;
  numero_ejecucion: number;
  checklist: ChecklistRespuesta[];
  mediciones: Medicion[];
  iniciada_en: string;
  cerrada_en?: string | null;
  notas?: string | null;
  observaciones?: string | null;
  evidencias?: Evidencia[];
  conformidad?: Conformidad | null;
};

export type EjecucionPatch = {
  notas?: string | null;
  observaciones?: string | null;
  checklist?: ChecklistRespuesta[];
  mediciones?: Medicion[];
};

export type HistorialEstado = {
  estado_nuevo: OtEstado;
  evento: string;
  ocurrido_en: string;
  estado_anterior?: OtEstado;
  motivo?: string | null;
  actor?: Perfil;
};

export type HistorialEquipoItem = {
  ot_id: string;
  codigo: string;
  estado: OtEstado;
  fecha: string;
  resumen: string;
  tecnico?: Perfil;
};

export type OTDetalle = OTResumen & {
  descripcion: string | null;
  asignaciones: Asignacion[];
  ultima_ejecucion: Ejecucion | null;
  historial: HistorialEstado[];
  duracion_min?: number;
  plantilla_checklist?: ChecklistItem[];
  estado_actualizado_en?: string;
};

export type Pagina<T> = {
  items: T[];
  page: number;
  page_size: number;
  total: number;
};

export type PaginaOTResumen = Pagina<OTResumen>;
export type PaginaHistorialEquipo = Pagina<HistorialEquipoItem>;

export type TransicionPayload = {
  tecnico_id?: string;
  ventana_inicio?: string;
  ventana_fin?: string;
  ejecucion_id?: string;
  [key: string]: unknown;
};

export type TransicionRequest = {
  evento: TransicionEvento | (string & {});
  estado_esperado: OtEstado;
  motivo?: string;
  payload?: TransicionPayload;
};

export type ApiError = {
  codigo: string;
  mensaje: string;
  estado_actual?: OtEstado;
};

export type MisOtsParams = {
  desde?: string;
  hasta?: string;
  estado?: OtEstado;
  page?: number;
  page_size?: number;
};

export type HistorialEquipoParams = {
  page?: number;
  page_size?: number;
};

export function isOtEstado(value: unknown): value is OtEstado {
  return typeof value === "string" && (OT_ESTADOS as readonly string[]).includes(value);
}

export function isPrioridad(value: unknown): value is Prioridad {
  return typeof value === "string" && (PRIORIDADES as readonly string[]).includes(value);
}

export function isTransicionEvento(value: unknown): value is TransicionEvento {
  return (
    typeof value === "string" &&
    (TRANSICION_EVENTOS as readonly string[]).includes(value)
  );
}

export function isTransicionCampoEvento(
  value: unknown
): value is TransicionCampoEvento {
  return (
    typeof value === "string" &&
    (TRANSICIONES_CAMPO as readonly string[]).includes(value)
  );
}
