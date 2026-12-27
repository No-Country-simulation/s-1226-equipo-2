package com.fieldflow.backend.ot;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum Prioridad {
    BAJA,
    MEDIA,
    ALTA,
    CRITICA;

    @JsonValue
    public String value() {
        return name().toLowerCase();
    }

    @JsonCreator
    public static Prioridad from(String value) {
        return valueOf(value.toUpperCase());
    }
}
