package com.fieldflow.backend.ejecucion;

import com.fieldflow.backend.conformidad.ConformidadCliente;
import com.fieldflow.backend.conformidad.ConformidadClienteRepository;
import com.fieldflow.backend.conformidad.ConformidadDto;
import com.fieldflow.backend.evidencia.EvidenciaDto;
import com.fieldflow.backend.evidencia.EvidenciaFoto;
import com.fieldflow.backend.evidencia.EvidenciaFotoRepository;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@RequiredArgsConstructor
public class EjecucionMapper {

    private final ChecklistRespuestaRepository checklistRepo;
    private final EvidenciaFotoRepository evidenciaRepo;
    private final ConformidadClienteRepository conformidadRepo;

    @Transactional(readOnly = true)
    public EjecucionDto toDto(Ejecucion ejecucion) {
        List<ChecklistRespuestaDto> checklist = checklistRepo
                .findByEjecucionIdOrderByItemIdAsc(ejecucion.getId()).stream()
                .map(this::toDto)
                .toList();
        List<MedicionDto> mediciones = MedicionJson.parse(ejecucion.getMediciones());
        List<EvidenciaDto> evidencias = evidenciaRepo
                .findByEjecucionIdOrderBySubidaEnAsc(ejecucion.getId()).stream()
                .map(this::toDto)
                .toList();
        ConformidadDto conformidad = conformidadRepo
                .findByEjecucionId(ejecucion.getId())
                .map(this::toDto)
                .orElse(null);
        return new EjecucionDto(
                ejecucion.getId(),
                ejecucion.getOt().getId(),
                ejecucion.getNumeroEjecucion(),
                ejecucion.getIniciadaEn(),
                ejecucion.getCerradaEn(),
                ejecucion.getNotas(),
                ejecucion.getObservaciones(),
                checklist,
                mediciones,
                evidencias,
                conformidad);
    }

    public ChecklistRespuestaDto toDto(ChecklistRespuesta r) {
        return new ChecklistRespuestaDto(
                r.getItemId(),
                r.getEtiqueta(),
                r.getTipo().value(),
                r.getResultado(),
                r.getValor() == null ? null : r.getValor().doubleValue(),
                r.getObservacion(),
                r.isCompletado());
    }

    public EvidenciaDto toDto(EvidenciaFoto e) {
        return new EvidenciaDto(
                e.getId(),
                e.getEjecucion().getId(),
                e.getStoragePath(),
                "/api/v1/evidencias/" + e.getId(),
                e.getMimeType(),
                e.getAncho(),
                e.getAlto(),
                e.getBytes(),
                e.getCapturadaEn(),
                e.getSubidaEn());
    }

    public ConformidadDto toDto(ConformidadCliente c) {
        return new ConformidadDto(
                c.getId(),
                c.getEjecucion().getId(),
                c.getFirmanteNombre(),
                c.getFirmanteCargo(),
                c.getResultado(),
                c.getComentario(),
                c.getFirmaStoragePath() == null ? null
                        : "/api/v1/evidencias/" + c.getFirmaStoragePath(),
                c.getRegistradaEn());
    }
}
