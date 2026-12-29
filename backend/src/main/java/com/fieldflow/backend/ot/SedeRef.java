package com.fieldflow.backend.ot;

import java.util.UUID;

public record SedeRef(
        UUID id, String nombre, String direccion, String referencia, String ciudad,
        String zonaHoraria) {
}
