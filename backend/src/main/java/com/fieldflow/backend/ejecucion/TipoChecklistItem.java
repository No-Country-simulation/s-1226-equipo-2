package com.fieldflow.backend.ejecucion;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum TipoChecklistItem {
    BOOLEANO,
    TEXTO,
    NUMERO;

    @JsonValue
    public String value() {
        return name().toLowerCase();
    }

    @JsonCreator
    public static TipoChecklistItem from(String value) {
        return valueOf(value.toUpperCase());
    }
}
