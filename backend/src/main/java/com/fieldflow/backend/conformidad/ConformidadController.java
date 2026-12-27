package com.fieldflow.backend.conformidad;

import com.fieldflow.backend.auth.SessionUser;
import jakarta.validation.Valid;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class ConformidadController {

    private final ConformidadService service;

    @PostMapping("/ejecuciones/{ejecucionId}/conformidad")
    public ResponseEntity<ConformidadDto> registrar(
            @PathVariable UUID ejecucionId,
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @Valid @RequestBody ConformidadRequest request,
            Authentication authentication) {
        SessionUser user = (SessionUser) authentication.getPrincipal();
        return ResponseEntity.status(201)
                .body(service.registrar(ejecucionId, request, idempotencyKey, user));
    }
}
