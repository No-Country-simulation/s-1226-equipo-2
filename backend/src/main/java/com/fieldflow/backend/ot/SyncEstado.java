package com.fieldflow.backend.ot;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

/**
 * Estado de sincronización local. Lo calcula la PWA, no el backend;
 * el API siempre responde SINCRONIZADO (ver contract/README.md).
 */
public enum SyncEstado {
    GUARDADO_LOCAL,
    ENVIANDO,
    SINCRONIZADO,
    ERROR;

    @JsonValue
    public String value() {
        return name().toLowerCase();
    }

    @JsonCreator
    public static SyncEstado from(String value) {
        return valueOf(value.toUpperCase());
    }
}
