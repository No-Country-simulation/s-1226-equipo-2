package com.fieldflow.backend.ejecucion;

import com.fieldflow.backend.auth.SessionUser;
import com.fieldflow.backend.error.IdempotenciaConflictoException;
import com.fieldflow.backend.error.NoEncontradoException;
import com.fieldflow.backend.error.ReglaNegocioException;
import com.fieldflow.backend.idempotencia.Idempotencia;
import com.fieldflow.backend.idempotencia.IdempotenciaId;
import com.fieldflow.backend.idempotencia.IdempotenciaRepository;
import com.fieldflow.backend.ot.AsignacionRepository;
import com.fieldflow.backend.user.Rol;
import com.fieldflow.backend.user.UsuarioRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

@Service
@RequiredArgsConstructor
public class EjecucionService {

    static final String ENDPOINT_PATCH = "PATCH /ejecuciones";
    private static final ObjectMapper JSON = new ObjectMapper();

    private final EjecucionRepository ejecucionRepo;
    private final ChecklistRespuestaRepository checklistRepo;
    private final AsignacionRepository asignacionRepo;
    private final UsuarioRepository usuarioRepo;
    private final IdempotenciaRepository idemRepo;
    private final EjecucionMapper mapper;

    @Transactional(readOnly = true)
    public EjecucionDto obtener(UUID ejecucionId, SessionUser user) {
        Ejecucion ejecucion = ejecucionRepo.findById(ejecucionId)
                .orElseThrow(() -> new NoEncontradoException(
                        "ejecución " + ejecucionId + " no existe"));
        if (user.getRol() != Rol.ADMIN && !esAsignado(ejecucion.getOt().getId(), user)) {
            throw new AccessDeniedException("El usuario no tiene permiso sobre el recurso");
        }
        return mapper.toDto(ejecucion);
    }

    @Transactional
    public EjecucionDto actualizar(UUID ejecucionId, EjecucionPatch patch,
            String idempotencyKey, SessionUser user) {

        Optional<Idempotencia> previo =
                idemRepo.findByIdEndpointAndIdClave(ENDPOINT_PATCH, idempotencyKey);
        if (previo.isPresent()) {
            EjecucionDto guardada = JSON.readValue(previo.get().getRespuesta(), EjecucionDto.class);
            if (!guardada.id().equals(ejecucionId)) {
                throw new IdempotenciaConflictoException(
                        "Idempotency-Key reutilizada con otra ejecución");
            }
            return guardada;
        }

        Ejecucion ejecucion = ejecucionRepo.findById(ejecucionId)
                .orElseThrow(() -> new NoEncontradoException(
                        "ejecución " + ejecucionId + " no existe"));
        if (!esDueno(ejecucion.getOt().getId(), user)) {
            throw new AccessDeniedException("El usuario no tiene permiso sobre el recurso");
        }
        if (ejecucion.getCerradaEn() != null) {
            throw new ReglaNegocioException("ejecucion_cerrada",
                    "la ejecución ya está cerrada", 409);
        }

        if (patch.notas() != null) {
            ejecucion.setNotas(patch.notas());
        }
        if (patch.observaciones() != null) {
            ejecucion.setObservaciones(patch.observaciones());
        }
        if (patch.mediciones() != null) {
            ejecucion.setMediciones(MedicionJson.write(patch.mediciones()));
        }
        if (patch.checklist() != null) {
            aplicarChecklist(ejecucion, patch.checklist());
        }

        try {
            ejecucionRepo.saveAndFlush(ejecucion);
        } catch (DataIntegrityViolationException ex) {
            throw new ReglaNegocioException("evidencia_incompleta",
                    "el ítem N/A requiere justificación", 400);
        }

        EjecucionDto dto = mapper.toDto(ejecucion);
        guardarIdempotencia(idempotencyKey, user, dto);
        return dto;
    }

    private void aplicarChecklist(Ejecucion ejecucion,
            java.util.List<EjecucionPatch.ChecklistItemPatch> items) {
        for (EjecucionPatch.ChecklistItemPatch item : items) {
            ChecklistRespuesta respuesta = checklistRepo
                    .findByEjecucionIdAndItemId(ejecucion.getId(), item.id())
                    .orElseThrow(() -> new ReglaNegocioException("solicitud_invalida",
                            "item de checklist desconocido: " + item.id()));
            if (item.resultado() != null
                    && "N/A".equalsIgnoreCase(item.resultado().trim())
                    && (item.observacion() == null || item.observacion().isBlank())) {
                throw new ReglaNegocioException("evidencia_incompleta",
                        "el ítem N/A requiere justificación", 400);
            }
            if (item.resultado() != null) {
                respuesta.setResultado(item.resultado());
            }
            if (item.valor() != null) {
                respuesta.setValor(BigDecimal.valueOf(item.valor()));
            }
            if (item.observacion() != null) {
                respuesta.setObservacion(item.observacion());
            }
            if (item.completado() != null) {
                respuesta.setCompletado(item.completado());
            }
            checklistRepo.save(respuesta);
        }
    }

    private void guardarIdempotencia(String clave, SessionUser user, EjecucionDto dto) {
        Idempotencia idem = new Idempotencia();
        idem.setId(new IdempotenciaId(ENDPOINT_PATCH, clave));
        idem.setActor(usuarioRepo.findById(user.getSub()).orElse(null));
        idem.setRespuesta(JSON.writeValueAsString(dto));
        idem.setCreadaEn(Instant.now());
        try {
            idemRepo.saveAndFlush(idem);
        } catch (DataIntegrityViolationException ex) {
            // Otra petición con la misma clave gano la carrera: se ignora.
        }
    }

    private boolean esDueno(UUID otId, SessionUser user) {
        return asignacionRepo.findByTecnicoIdAndActivaTrue(user.getSub()).stream()
                .anyMatch(a -> a.getOt().getId().equals(otId) && a.isEsDueno());
    }

    private boolean esAsignado(UUID otId, SessionUser user) {
        return asignacionRepo.findByTecnicoIdAndActivaTrue(user.getSub()).stream()
                .anyMatch(a -> a.getOt().getId().equals(otId));
    }
}
