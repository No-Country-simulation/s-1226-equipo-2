package com.fieldflow.backend.conformidad;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum ConformidadResultado {
    CONFORME,
    CONFORME_CON_OBSERVACIONES,
    NO_CONFORME,
    SIN_FIRMA;

    @JsonValue
    public String value() {
        return name().toLowerCase();
    }

    @JsonCreator
    public static ConformidadResultado from(String value) {
        return valueOf(value.toUpperCase());
    }
}
