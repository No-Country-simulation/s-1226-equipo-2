package com.fieldflow.backend.ot;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum OtEstado {
    PENDIENTE,
    ASIGNADA,
    REPROGRAMADA,
    EN_CAMINO,
    EN_EJECUCION,
    PENDIENTE_CONFORMIDAD,
    FINALIZADA,
    CANCELADA;

    @JsonValue
    public String value() {
        return name().toLowerCase();
    }

    @JsonCreator
    public static OtEstado from(String value) {
        return valueOf(value.toUpperCase());
    }
}
