package com.fieldflow.backend.ot;

import java.util.UUID;

public record ClienteRef(UUID id, String nombre, String contacto, String telefono) {
}
