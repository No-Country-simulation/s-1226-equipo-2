package com.fieldflow.backend.ot;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/**
 * Eventos canónicos. Cada evento tiene un único par (desde, hacia) o un
 * conjunto cerrado; espejo de `evento_transicion_valida` en schema.sql.
 */
public enum TransicionEvento {
    ASIGNAR("asignar"),
    CONFIRMAR_AGENDA("confirmar_agenda"),
    MOVER_AGENDA("mover_agenda"),
    QUITAR_ULTIMO_TECNICO("quitar_ultimo_tecnico"),
    INICIAR_VIAJE("iniciar_viaje"),
    INICIAR_TRABAJO("iniciar_trabajo"),
    COMPLETAR_TRABAJO("completar_trabajo"),
    RECHAZO_CONFORMIDAD("rechazo_conformidad"),
    FINALIZAR("finalizar"),
    CIERRE_SIN_FIRMA("cierre_sin_firma"),
    REPROGRAMAR("reprogramar"),
    CANCELAR("cancelar");

    private static final Map<String, Map<OtEstado, OtEstado>> MATRIZ = Map.ofEntries(
            Map.entry("asignar", Map.of(OtEstado.PENDIENTE, OtEstado.ASIGNADA)),
            Map.entry("confirmar_agenda", Map.of(OtEstado.REPROGRAMADA, OtEstado.ASIGNADA)),
            Map.entry("mover_agenda", Map.of(OtEstado.ASIGNADA, OtEstado.ASIGNADA)),
            Map.entry("quitar_ultimo_tecnico",
                    Map.of(OtEstado.ASIGNADA, OtEstado.PENDIENTE)),
            Map.entry("iniciar_viaje", Map.of(OtEstado.ASIGNADA, OtEstado.EN_CAMINO)),
            Map.entry("iniciar_trabajo", Map.of(OtEstado.EN_CAMINO, OtEstado.EN_EJECUCION)),
            Map.entry("completar_trabajo",
                    Map.of(OtEstado.EN_EJECUCION, OtEstado.PENDIENTE_CONFORMIDAD)),
            Map.entry("rechazo_conformidad",
                    Map.of(OtEstado.PENDIENTE_CONFORMIDAD, OtEstado.EN_EJECUCION)),
            Map.entry("finalizar", Map.of(OtEstado.PENDIENTE_CONFORMIDAD, OtEstado.FINALIZADA)),
            Map.entry("cierre_sin_firma",
                    Map.of(OtEstado.PENDIENTE_CONFORMIDAD, OtEstado.FINALIZADA)),
            Map.entry("reprogramar", Map.of(
                    OtEstado.PENDIENTE, OtEstado.REPROGRAMADA,
                    OtEstado.ASIGNADA, OtEstado.REPROGRAMADA,
                    OtEstado.EN_CAMINO, OtEstado.REPROGRAMADA,
                    OtEstado.EN_EJECUCION, OtEstado.REPROGRAMADA)),
            Map.entry("cancelar", Map.of(
                    OtEstado.PENDIENTE, OtEstado.CANCELADA,
                    OtEstado.ASIGNADA, OtEstado.CANCELADA,
                    OtEstado.REPROGRAMADA, OtEstado.CANCELADA,
                    OtEstado.EN_CAMINO, OtEstado.CANCELADA,
                    OtEstado.EN_EJECUCION, OtEstado.CANCELADA,
                    OtEstado.PENDIENTE_CONFORMIDAD, OtEstado.CANCELADA)));

    private static final Set<String> EVENTOS_DE_CAMPO = Set.of(
            "iniciar_viaje", "iniciar_trabajo", "completar_trabajo");

    private static final Set<String> EVENTOS_CON_MOTIVO = Set.of(
            "quitar_ultimo_tecnico", "reprogramar", "cancelar",
            "rechazo_conformidad", "cierre_sin_firma");

    private final String value;

    TransicionEvento(String value) {
        this.value = value;
    }

    @JsonValue
    public String value() {
        return value;
    }

    @JsonCreator
    public static TransicionEvento from(String value) {
        for (TransicionEvento e : values()) {
            if (e.value.equals(value)) {
                return e;
            }
        }
        throw new IllegalArgumentException("evento desconocido: " + value);
    }

    public static Optional<OtEstado> estadoNuevo(TransicionEvento evento, OtEstado desde) {
        Map<OtEstado, OtEstado> opciones = MATRIZ.get(evento.value);
        if (opciones == null) {
            return Optional.empty();
        }
        return Optional.ofNullable(opciones.get(desde));
    }

    public boolean esDeCampo() {
        return EVENTOS_DE_CAMPO.contains(value);
    }

    public boolean exigeMotivo() {
        return EVENTOS_CON_MOTIVO.contains(value);
    }
}
