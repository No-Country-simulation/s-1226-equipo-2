package com.fieldflow.backend.evidencia;

import com.fieldflow.backend.auth.SessionUser;
import java.io.IOException;
import java.time.Duration;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.InvalidMediaTypeException;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequiredArgsConstructor
public class EvidenciaController {

    private final EvidenciaService service;

    @PostMapping(value = "/ejecuciones/{ejecucionId}/evidencias",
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

    @GetMapping("/evidencias/{evidenciaId}")
    public ResponseEntity<byte[]> descargar(
            @PathVariable UUID evidenciaId,
            Authentication authentication) {
        SessionUser user = (SessionUser) authentication.getPrincipal();
        EvidenciaService.EvidenciaArchivo archivo = service.descargar(evidenciaId, user);
        MediaType contentType;
        try {
            contentType = MediaType.parseMediaType(archivo.mimeType());
        } catch (InvalidMediaTypeException ex) {
            contentType = MediaType.APPLICATION_OCTET_STREAM;
        }
        return ResponseEntity.ok()
                .contentType(contentType)
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(5)).cachePrivate())
                .header("X-Content-Type-Options", "nosniff")
                .body(archivo.bytes());
    }
}
