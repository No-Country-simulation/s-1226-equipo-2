package com.fieldflow.backend.conformidad;

import com.fieldflow.backend.auth.SessionUser;
import jakarta.validation.Valid;
import java.time.Duration;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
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

    @GetMapping("/conformidades/{conformidadId}/firma")
    public ResponseEntity<byte[]> descargarFirma(
            @PathVariable UUID conformidadId,
            Authentication authentication) {
        SessionUser user = (SessionUser) authentication.getPrincipal();
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_PNG)
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(5)).cachePrivate())
                .header("X-Content-Type-Options", "nosniff")
                .body(service.descargarFirma(conformidadId, user));
    }
}
