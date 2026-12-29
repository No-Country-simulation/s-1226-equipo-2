package com.fieldflow.backend.ejecucion;

import com.fieldflow.backend.auth.SessionUser;
import jakarta.validation.Valid;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class EjecucionController {

    private final EjecucionService service;

    @GetMapping("/ejecuciones/{ejecucionId}")
    public ResponseEntity<EjecucionDto> obtener(
            @PathVariable UUID ejecucionId,
            Authentication authentication) {
        SessionUser user = (SessionUser) authentication.getPrincipal();
        return ResponseEntity.ok(service.obtener(ejecucionId, user));
    }

    @PatchMapping("/ejecuciones/{ejecucionId}")
    public ResponseEntity<EjecucionDto> actualizar(
            @PathVariable UUID ejecucionId,
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @RequestBody EjecucionPatch patch,
            Authentication authentication) {
        SessionUser user = (SessionUser) authentication.getPrincipal();
        return ResponseEntity.ok(service.actualizar(ejecucionId, patch, idempotencyKey, user));
    }
}
