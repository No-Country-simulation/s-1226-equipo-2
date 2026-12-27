package com.fieldflow.backend.evidencia;

import com.fieldflow.backend.auth.SessionUser;
import java.io.IOException;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/ejecuciones")
@RequiredArgsConstructor
public class EvidenciaController {

    private final EvidenciaService service;

    @PostMapping(value = "/{ejecucionId}/evidencias",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<EvidenciaDto> subir(
            @PathVariable UUID ejecucionId,
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @RequestPart("archivo") MultipartFile archivo,
            @RequestParam(value = "capturada_en", required = false) String capturadaEn,
            @RequestParam(value = "sha256", required = false) String sha256,
            Authentication authentication) throws IOException {
        SessionUser user = (SessionUser) authentication.getPrincipal();
        return ResponseEntity.status(201)
                .body(service.subir(ejecucionId, archivo, capturadaEn, sha256,
                        idempotencyKey, user));
    }
}
