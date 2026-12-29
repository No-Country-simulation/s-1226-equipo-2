package com.fieldflow.backend.ejecucion;

import java.util.List;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

/** Parsea la columna JSON `ejecucion_intervencion.mediciones`. */
final class MedicionJson {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private MedicionJson() {
    }

    static List<MedicionDto> parse(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }
        try {
            return MAPPER.readValue(json, new TypeReference<List<MedicionDto>>() { });
        } catch (RuntimeException ex) {
            return List.of();
        }
    }

    static String write(List<MedicionDto> mediciones) {
        try {
            return MAPPER.writeValueAsString(mediciones);
        } catch (RuntimeException ex) {
            return "[]";
        }
    }
}
