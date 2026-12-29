package com.fieldflow.backend.evidencia;

import java.time.Instant;
import java.util.UUID;

public record EvidenciaDto(
        UUID id, UUID ejecucionId, String storagePath, String urlFirmada, String mimeType,
        Integer ancho, Integer alto, Integer bytes, Instant capturadaEn, Instant subidaEn) {
}
