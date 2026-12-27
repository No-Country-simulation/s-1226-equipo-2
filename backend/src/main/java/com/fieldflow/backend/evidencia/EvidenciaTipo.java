package com.fieldflow.backend.evidencia;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum EvidenciaTipo {
    FOTO,
    FIRMA;

    @JsonValue
    public String value() {
        return name().toLowerCase();
    }

    @JsonCreator
    public static EvidenciaTipo from(String value) {
        return valueOf(value.toUpperCase());
    }
}
