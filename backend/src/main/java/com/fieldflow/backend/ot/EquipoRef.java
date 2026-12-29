package com.fieldflow.backend.ot;

import java.util.UUID;

public record EquipoRef(
        UUID id, String nombre, String marca, String modelo, String numeroSerie,
        Prioridad criticidad) {
}
