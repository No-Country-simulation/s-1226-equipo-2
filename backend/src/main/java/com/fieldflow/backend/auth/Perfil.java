package com.fieldflow.backend.auth;

import com.fieldflow.backend.user.Rol;
import java.time.Instant;
import java.util.UUID;

public record Perfil(UUID id, String nombre, Rol rol, String telefono) {

    public static Perfil from(SessionUser user) {
        return new Perfil(user.getSub(), user.getNombre(), user.getRol(), user.getTelefono());
    }
}
