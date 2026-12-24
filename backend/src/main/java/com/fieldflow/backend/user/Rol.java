package com.fieldflow.backend.user;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum Rol {
    ADMIN,
    TECNICO;

    @JsonValue
    public String value() {
        return name().toLowerCase();
    }

    @JsonCreator
    public static Rol from(String value) {
        return valueOf(value.toUpperCase());
    }
}
