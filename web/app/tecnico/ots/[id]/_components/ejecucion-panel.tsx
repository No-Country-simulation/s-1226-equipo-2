"use client";

import { useEffect, useId, useRef, useState } from "react";
import type {
  ChecklistItem,
  ChecklistItemTipo,
  ChecklistRespuesta,
  Ejecucion,
  Medicion,
} from "@/lib/api/openapi-types";
import { formatFechaHora } from "@/lib/ots-ui";
import { COLOR_SYNC, ETIQUETA_SYNC } from "@/lib/sync-ui";
import {
  esItemChecklistValido,
  esResultadoNa,
  evaluarPuertasCompletarTrabajo,
} from "@/lib/ejecucion-puertas";
import { EvidenciasFotos } from "./evidencias-fotos";

type Props = {
  ejecucion: Ejecucion | null;
  plantillaChecklist?: ChecklistItem[];
  requiereFoto?: boolean;
  enviandoCompletar?: boolean;
  bloqueadoAccion?: boolean;
  onCompletarTrabajo?: () => void;
  onPuertasChange?: (cumple: boolean) => void;
};

type ItemApi = Partial<ChecklistRespuesta> & { item_id?: string };

type BorradorLocal = {
  checklist: ChecklistRespuesta[];
  notas: string;
  observaciones: string;
  mediciones: Medicion[];
  origen: "ejecucion" | "plantilla";
};

const OPCIONES_BOOLEANO = [
  { valor: "si", etiqueta: "Sí" },
  { valor: "no", etiqueta: "No" },
  { valor: "N/A", etiqueta: "N/A" },
] as const;

const formatoHoraLocal = new Intl.DateTimeFormat("es-CO", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

function normalizarTipo(tipo: unknown): ChecklistItemTipo {
  if (tipo === "texto" || tipo === "numero" || tipo === "booleano") return tipo;
  return "booleano";
}

function esNa(item: Pick<ChecklistRespuesta, "resultado">): boolean {
  return esResultadoNa(item.resultado);
}

function normalizarResultadoInicial(
  resultado: unknown,
  tipo: ChecklistItemTipo,
  valor: number | null
): string | null {
  if (typeof resultado === "string" && resultado.trim()) {
    const limpio = resultado.trim();
    const upper = limpio.toUpperCase();
    if (upper === "N/A" || upper === "NA") return "N/A";
    if (tipo === "booleano") {
      const lower = limpio.toLowerCase();
      if (lower === "si" || lower === "sí" || lower === "true") return "si";
      if (lower === "no" || lower === "false") return "no";
    }
    return limpio;
  }
  if (tipo === "numero" && valor !== null) return String(valor);
  return null;
}

function esItemCompleto(item: ChecklistRespuesta): boolean {
  return esItemChecklistValido(item);
}

function normalizarItemApi(raw: ItemApi, index: number): ChecklistRespuesta {
  const tipo = normalizarTipo(raw.tipo);
  const valor = typeof raw.valor === "number" && Number.isFinite(raw.valor) ? raw.valor : null;
  const base: ChecklistRespuesta = {
    id: raw.id?.trim() || raw.item_id?.trim() || `item_${index + 1}`,
    etiqueta: raw.etiqueta?.trim() || `Ítem ${index + 1}`,
    tipo,
    resultado: normalizarResultadoInicial(raw.resultado, tipo, valor),
    valor,
    observacion: typeof raw.observacion === "string" ? raw.observacion : "",
    completado: false,
  };
  return { ...base, completado: esItemCompleto(base) };
}

function crearBorradorInicial(
  ejecucion: Ejecucion | null,
  plantilla: ChecklistItem[]
): BorradorLocal {
  const checklistApi = Array.isArray(ejecucion?.checklist) ? ejecucion.checklist : [];
  const usarEjecucion = checklistApi.length > 0;
  const checklist = usarEjecucion
    ? checklistApi.map((raw, index) => normalizarItemApi(raw, index))
    : plantilla.map((item, index) => normalizarItemApi({ ...item }, index));

  return {
    checklist,
    notas: ejecucion?.notas ?? "",
    observaciones: ejecucion?.observaciones ?? "",
    mediciones: (ejecucion?.mediciones ?? []).map((m) => ({
      nombre: m.nombre ?? "",
      valor: m.valor ?? "",
      unidad: m.unidad ?? "",
    })),
    origen: usarEjecucion ? "ejecucion" : "plantilla",
  };
}

export function EjecucionPanel({
  ejecucion,
  plantillaChecklist = [],
  requiereFoto = false,
  enviandoCompletar = false,
  bloqueadoAccion = false,
  onCompletarTrabajo,
  onPuertasChange,
}: Props) {
  const baseId = useId();
  const [borrador, setBorrador] = useState<BorradorLocal>(() =>
    crearBorradorInicial(ejecucion, plantillaChecklist)
  );
  const [ultimoGuardado, setUltimoGuardado] = useState<string | null>(null);
  const valoresPreviosNaRef = useRef<
    Record<string, { resultado: string | null; valor: number | null }>
  >({});

  function marcarGuardadoLocal() {
    // Simulación visual de autosave local: solo estado en memoria, sin IndexedDB.
    setUltimoGuardado(formatoHoraLocal.format(new Date()));
  }

  function actualizarItem(id: string, cambios: Partial<ChecklistRespuesta>) {
    setBorrador((prev) => ({
      ...prev,
      checklist: prev.checklist.map((item) => {
        if (item.id !== id) return item;
        const actualizado = { ...item, ...cambios };
        return { ...actualizado, completado: esItemCompleto(actualizado) };
      }),
    }));
    marcarGuardadoLocal();
  }

  function alternarNaNoBooleano(item: ChecklistRespuesta) {
    if (esNa(item)) {
      const previo = valoresPreviosNaRef.current[item.id];
      actualizarItem(item.id, {
        resultado: previo?.resultado ?? null,
        valor: item.tipo === "numero" ? (previo?.valor ?? null) : null,
      });
      return;
    }
    valoresPreviosNaRef.current[item.id] = {
      resultado: item.resultado ?? null,
      valor: item.valor ?? null,
    };
    actualizarItem(item.id, { resultado: "N/A", valor: null });
  }

  function onCambiarNumero(id: string, texto: string) {
    const numero = texto.trim() === "" ? null : Number(texto);
    actualizarItem(id, {
      resultado: texto === "" ? null : texto,
      valor: numero !== null && Number.isFinite(numero) ? numero : null,
    });
  }

  function onAgregarMedicion() {
    setBorrador((prev) => ({
      ...prev,
      mediciones: [...prev.mediciones, { nombre: "", valor: "", unidad: "" }],
    }));
    marcarGuardadoLocal();
  }

  function onCambiarMedicion(index: number, cambios: Partial<Medicion>) {
    setBorrador((prev) => ({
      ...prev,
      mediciones: prev.mediciones.map((m, i) => (i === index ? { ...m, ...cambios } : m)),
    }));
    marcarGuardadoLocal();
  }

  function onQuitarMedicion(index: number) {
    setBorrador((prev) => ({
      ...prev,
      mediciones: prev.mediciones.filter((_, i) => i !== index),
    }));
    marcarGuardadoLocal();
  }

  const puertas = evaluarPuertasCompletarTrabajo({
    checklist: borrador.checklist,
    notas: borrador.notas,
    observaciones: borrador.observaciones,
  });
  const ejecucionAbierta = Boolean(ejecucion && !ejecucion.cerrada_en);
  const motivosBloqueo = [...puertas.motivosBloqueo];
  if (!ejecucion) {
    motivosBloqueo.push(
      "No hay una ejecución registrada en la API asociada a la OT; no se puede ejecutar completar_trabajo."
    );
  } else if (ejecucion.cerrada_en) {
    motivosBloqueo.push("La ejecución ya está cerrada y no admite completar_trabajo.");
  }

  const cumplePuertasYContexto = puertas.cumple && ejecucionAbierta;
  const puedeCompletar =
    cumplePuertasYContexto &&
    Boolean(onCompletarTrabajo) &&
    !bloqueadoAccion &&
    !enviandoCompletar;

  useEffect(() => {
    onPuertasChange?.(cumplePuertasYContexto);
  }, [cumplePuertasYContexto, onPuertasChange]);

  const completados = puertas.itemsCompletos;
  const tituloId = `${baseId}-titulo`;
  const puertasResumenId = `${baseId}-puertas-resumen`;

  return (
    <section
      aria-labelledby={tituloId}
      className="space-y-4 rounded-xl border border-ff-border bg-ff-surface p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id={tituloId}
          className="font-ff-data text-[11px] uppercase tracking-widest text-ff-text-muted"
        >
          Ejecución en campo
        </h2>
        <span
          role="status"
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${COLOR_SYNC.guardado_local.fondo} ${COLOR_SYNC.guardado_local.texto}`}
        >
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full ${COLOR_SYNC.guardado_local.punto}`}
          />
          {ETIQUETA_SYNC.guardado_local}
        </span>
      </div>

      <div className="space-y-1 text-xs text-ff-text-muted">
        {ejecucion ? (
          <p>
            Ejecución #{ejecucion.numero_ejecucion} · iniciada{" "}
            {formatFechaHora(ejecucion.iniciada_en)}
          </p>
        ) : null}
        <p>
          {ultimoGuardado
            ? `Borrador en memoria actualizado a las ${ultimoGuardado} (demo, sin IndexedDB).`
            : "Los cambios se conservan en memoria durante esta sesión de demo (sin IndexedDB)."}
        </p>
      </div>

      {borrador.origen === "plantilla" ? (
        <p className="rounded-lg border border-ff-border bg-ff-bg p-3 text-xs text-ff-text-muted">
          La OT no trae respuestas de ejecución cargadas; se inicializó un snapshot en
          memoria con los ítems vigentes de la plantilla (sin modificar la plantilla).
        </p>
      ) : null}

      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold text-ff-text">Checklist (snapshot)</h3>
          <span className="font-ff-data text-xs text-ff-text-muted">
            {completados} de {borrador.checklist.length} ítems completos
          </span>
        </div>

        {borrador.checklist.length === 0 ? (
          <p className="text-xs text-ff-text-muted">
            No hay ítems de checklist disponibles para esta ejecución.
          </p>
        ) : (
          <ol className="space-y-3">
            {borrador.checklist.map((item, index) => {
              const itemNa = esNa(item);
              const faltaJustificacion = itemNa && !item.observacion?.trim();
              const obsId = `${baseId}-${item.id}-obs`;
              const obsErrorId = `${obsId}-error`;
              const inputId = `${baseId}-${item.id}-valor`;

              return (
                <li
                  key={`${item.id}-${index}`}
                  className="space-y-3 rounded-lg border border-ff-border bg-ff-bg p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-ff-text">{item.etiqueta}</p>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        faltaJustificacion
                          ? "bg-[#FEF3C7] text-[#92400E]"
                          : item.completado
                            ? "bg-[#DCFCE7] text-[#166534]"
                            : "bg-ff-surface-muted text-ff-text-muted"
                      }`}
                    >
                      {faltaJustificacion
                        ? "Falta justificación"
                        : item.completado
                          ? "Completo"
                          : "Pendiente"}
                    </span>
                  </div>

                  {item.tipo === "booleano" ? (
                    <fieldset className="space-y-1.5">
                      <legend className="sr-only">Resultado de {item.etiqueta}</legend>
                      <div className="flex flex-wrap gap-2">
                        {OPCIONES_BOOLEANO.map((opcion) => {
                          const seleccionado =
                            opcion.valor === "N/A"
                              ? itemNa
                              : (item.resultado ?? "").trim().toLowerCase() === opcion.valor;
                          return (
                            <label
                              key={opcion.valor}
                              className={`inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                                seleccionado
                                  ? "border-ff-primary bg-ff-primary-soft text-ff-primary"
                                  : "border-ff-border bg-white text-ff-text"
                              }`}
                            >
                              <input
                                type="radio"
                                name={`${baseId}-${item.id}-booleano`}
                                value={opcion.valor}
                                checked={seleccionado}
                                onChange={() =>
                                  actualizarItem(item.id, {
                                    resultado: opcion.valor,
                                    valor: null,
                                  })
                                }
                                className="accent-ff-primary"
                              />
                              {opcion.etiqueta}
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <label htmlFor={inputId} className="sr-only">
                          {item.tipo === "numero" ? "Valor numérico" : "Respuesta"} de{" "}
                          {item.etiqueta}
                        </label>
                        <input
                          id={inputId}
                          type={item.tipo === "numero" ? "number" : "text"}
                          step={item.tipo === "numero" ? "any" : undefined}
                          inputMode={item.tipo === "numero" ? "decimal" : undefined}
                          disabled={itemNa}
                          value={itemNa ? "" : (item.resultado ?? "")}
                          placeholder={
                            itemNa
                              ? "Ítem marcado como N/A"
                              : item.tipo === "numero"
                                ? "Ingresá un valor numérico"
                                : "Escribí el resultado del ítem"
                          }
                          onChange={(e) =>
                            item.tipo === "numero"
                              ? onCambiarNumero(item.id, e.target.value)
                              : actualizarItem(item.id, {
                                  resultado: e.target.value,
                                  valor: null,
                                })
                          }
                          className="h-10 min-w-0 flex-1 rounded-lg border border-ff-border bg-white px-3 text-sm text-ff-text disabled:bg-ff-surface-muted disabled:text-ff-text-muted"
                        />
                        <button
                          type="button"
                          aria-pressed={itemNa}
                          onClick={() => alternarNaNoBooleano(item)}
                          className={`h-10 rounded-lg border px-3 text-xs font-semibold ${
                            itemNa
                              ? "border-ff-primary bg-ff-primary-soft text-ff-primary"
                              : "border-ff-border bg-white text-ff-text hover:bg-ff-surface-muted"
                          }`}
                        >
                          N/A
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <label htmlFor={obsId} className="block text-xs font-medium text-ff-text">
                      {itemNa ? "Justificación N/A *" : "Observación del ítem (opcional)"}
                    </label>
                    <textarea
                      id={obsId}
                      rows={2}
                      required={itemNa}
                      aria-required={itemNa || undefined}
                      aria-invalid={faltaJustificacion}
                      aria-describedby={faltaJustificacion ? obsErrorId : undefined}
                      aria-label={
                        itemNa
                          ? `Justificación N/A: ${item.etiqueta}`
                          : `Observación del ítem: ${item.etiqueta}`
                      }
                      value={item.observacion ?? ""}
                      onChange={(e) =>
                        actualizarItem(item.id, { observacion: e.target.value })
                      }
                      placeholder={
                        itemNa
                          ? "Explicá por qué este ítem no aplica..."
                          : "Detalle adicional del ítem (opcional)"
                      }
                      className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-ff-text ${
                        faltaJustificacion
                          ? "border-ff-error focus:outline-ff-error"
                          : "border-ff-border"
                      }`}
                    />
                    {faltaJustificacion ? (
                      <p id={obsErrorId} role="alert" className="text-xs font-medium text-ff-error">
                        La justificación es obligatoria cuando el ítem se marca como N/A.
                      </p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <div className="space-y-3 border-t border-ff-border pt-4">
        <h3 className="text-sm font-semibold text-ff-text">Notas y observaciones</h3>
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-ff-text">Notas</span>
            <textarea
              rows={3}
              value={borrador.notas}
              onChange={(e) => {
                setBorrador((prev) => ({ ...prev, notas: e.target.value }));
                marcarGuardadoLocal();
              }}
              placeholder="Notas sobre el trabajo realizado, repuestos o procedimientos..."
              className="w-full rounded-lg border border-ff-border bg-white px-3 py-2 text-sm text-ff-text"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-ff-text">Observaciones</span>
            <textarea
              rows={3}
              value={borrador.observaciones}
              onChange={(e) => {
                setBorrador((prev) => ({ ...prev, observaciones: e.target.value }));
                marcarGuardadoLocal();
              }}
              placeholder="Observaciones generales del equipo o del servicio..."
              className="w-full rounded-lg border border-ff-border bg-white px-3 py-2 text-sm text-ff-text"
            />
          </label>
        </div>
      </div>

      <div className="space-y-3 border-t border-ff-border pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-ff-text">Mediciones</h3>
          <button
            type="button"
            onClick={onAgregarMedicion}
            className="inline-flex h-9 items-center rounded-lg border border-ff-border bg-white px-3 text-xs font-semibold text-ff-primary hover:bg-ff-primary-soft"
          >
            + Agregar medición
          </button>
        </div>

        {borrador.mediciones.length === 0 ? (
          <p className="text-xs text-ff-text-muted">
            Sin mediciones registradas. Podés agregar las que corresponda anotar.
          </p>
        ) : (
          <ul className="space-y-2">
            {borrador.mediciones.map((medicion, index) => (
              <li
                key={`medicion-${index}`}
                className="space-y-2 rounded-lg border border-ff-border bg-ff-bg p-3"
              >
                <div className="grid gap-2 sm:grid-cols-3">
                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-ff-text-muted">Nombre</span>
                    <input
                      type="text"
                      aria-label={`Nombre de medición ${index + 1}`}
                      value={medicion.nombre}
                      onChange={(e) => onCambiarMedicion(index, { nombre: e.target.value })}
                      placeholder="Ej.: Voltaje de salida"
                      className="h-9 w-full rounded-lg border border-ff-border bg-white px-2.5 text-xs text-ff-text"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-ff-text-muted">Valor</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label={`Valor de medición ${index + 1}`}
                      value={medicion.valor}
                      onChange={(e) => onCambiarMedicion(index, { valor: e.target.value })}
                      placeholder="Ej.: 220"
                      className="h-9 w-full rounded-lg border border-ff-border bg-white px-2.5 text-xs text-ff-text"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-ff-text-muted">Unidad</span>
                    <input
                      type="text"
                      aria-label={`Unidad de medición ${index + 1}`}
                      value={medicion.unidad ?? ""}
                      onChange={(e) => onCambiarMedicion(index, { unidad: e.target.value })}
                      placeholder="V, mm, °C..."
                      className="h-9 w-full rounded-lg border border-ff-border bg-white px-2.5 text-xs text-ff-text"
                    />
                  </label>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => onQuitarMedicion(index)}
                    aria-label={`Quitar medición ${index + 1}`}
                    className="text-xs font-semibold text-ff-error hover:underline"
                  >
                    Quitar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <EvidenciasFotos
        ejecucionId={ejecucion?.id ?? null}
        evidenciasIniciales={ejecucion?.evidencias ?? []}
        requiereFoto={requiereFoto}
      />

      <div className="space-y-3 border-t border-ff-border pt-4">
        <h3 className="text-sm font-semibold text-ff-text">
          Puertas para completar trabajo
        </h3>

        <ul className="space-y-2 text-xs">
          <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ff-border bg-ff-bg px-3 py-2">
            <span className="text-ff-text">
              Checklist 100% ({puertas.itemsCompletos} de {puertas.totalItems} ítems)
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                puertas.checklistOk
                  ? "bg-[#DCFCE7] text-[#166534]"
                  : "bg-[#FEF3C7] text-[#92400E]"
              }`}
            >
              {puertas.checklistOk ? "Cumplida" : "Pendiente"}
            </span>
          </li>
          <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ff-border bg-ff-bg px-3 py-2">
            <span className="text-ff-text">
              Al menos 1 nota u observación general
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                puertas.tieneNotaUObservacion
                  ? "bg-[#DCFCE7] text-[#166534]"
                  : "bg-[#FEF3C7] text-[#92400E]"
              }`}
            >
              {puertas.tieneNotaUObservacion ? "Cumplida" : "Pendiente"}
            </span>
          </li>
          <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ff-border bg-ff-bg px-3 py-2 text-ff-text-muted">
            <span>Fotos de evidencia (recomendadas, en carga o con error)</span>
            <span className="rounded-full bg-ff-surface-muted px-2 py-0.5 text-[11px] font-semibold text-ff-text-muted">
              No bloquean
            </span>
          </li>
        </ul>

        <div id={puertasResumenId} className="space-y-1 text-xs" aria-live="polite">
          {motivosBloqueo.length > 0 ? (
            <ul className="list-disc space-y-0.5 pl-4 text-ff-text-muted">
              {motivosBloqueo.map((motivo) => (
                <li key={motivo}>{motivo}</li>
              ))}
            </ul>
          ) : (
            <p className="font-medium text-[#166534]">
              Puertas cumplidas. Podés completar el trabajo y pasar a Pendiente
              conformidad.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <button
            type="button"
            disabled={!puedeCompletar}
            aria-describedby={puertasResumenId}
            onClick={() => {
              if (puedeCompletar) onCompletarTrabajo?.();
            }}
            className="inline-flex h-10 items-center rounded-lg bg-ff-primary px-4 text-sm font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {enviandoCompletar ? "Registrando..." : "Completar trabajo"}
          </button>
          <p className="text-[11px] text-ff-text-muted">
            La transición <code className="font-ff-data">completar_trabajo</code> se
            ejecuta y confirma desde «Acciones de campo», que gestiona errores, 409 y
            refresco del detalle e historial.
          </p>
        </div>
      </div>
    </section>
  );
}
