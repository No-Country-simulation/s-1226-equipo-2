package com.fieldflow.backend.sync;

import com.fieldflow.backend.error.NoEncontradoException;
import com.fieldflow.backend.error.ReglaNegocioException;
import java.time.Instant;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Stubs intencionales del contrato (ver contract/README.md):
 * GET /sync/cambios → 501, POST /sync/cambios/{id}/reintentar → 404.
 */
@RestController
@RequestMapping("/sync/cambios")
public class SyncController {

    @GetMapping
    public ResponseEntity<?> listar(
            @RequestParam(value = "since", required = false) String since) {
        if (since == null || since.isBlank()) {
            throw new ReglaNegocioException("solicitud_invalida",
                    "el parámetro since es obligatorio");
        }
        try {
            Instant.parse(since);
        } catch (RuntimeException ex) {
            throw new ReglaNegocioException("solicitud_invalida",
                    "since debe ser una fecha ISO-8601");
        }
        throw new ReglaNegocioException("no_implementado",
                "GET /sync/cambios no está implementado en el MVP", 501);
    }

    @PostMapping("/{cambioId}/reintentar")
    public Map<String, Object> reintentar(@PathVariable String cambioId) {
        throw new NoEncontradoException("cambio " + cambioId + " no existe");
    }
}
