package com.fieldflow.backend.conformidad;

import com.fieldflow.backend.auth.SessionUser;
import com.fieldflow.backend.ejecucion.Ejecucion;
import com.fieldflow.backend.ejecucion.EjecucionRepository;
import com.fieldflow.backend.error.ConflictoException;
import com.fieldflow.backend.error.NoEncontradoException;
import com.fieldflow.backend.error.ReglaNegocioException;
import com.fieldflow.backend.evidencia.AlmacenEvidencias;
import com.fieldflow.backend.idempotencia.Idempotencia;
import com.fieldflow.backend.idempotencia.IdempotenciaId;
import com.fieldflow.backend.idempotencia.IdempotenciaRepository;
import com.fieldflow.backend.ot.OtEstado;
import com.fieldflow.backend.user.UsuarioRepository;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

@Service
@RequiredArgsConstructor
public class ConformidadService {

    static final String ENDPOINT = "POST /ejecuciones/conformidad";
    private static final ObjectMapper JSON = new ObjectMapper();

    private final EjecucionRepository ejecucionRepo;
    private final ConformidadClienteRepository conformidadRepo;
    private final UsuarioRepository usuarioRepo;
    private final IdempotenciaRepository idemRepo;
    private final AlmacenEvidencias almacen;

    @Transactional
    public ConformidadDto registrar(UUID ejecucionId, ConformidadRequest request,
            String idempotencyKey, SessionUser admin) {

        Optional<Idempotencia> previo =
                idemRepo.findByIdEndpointAndIdClave(ENDPOINT, idempotencyKey);
        if (previo.isPresent()) {
            return JSON.readValue(previo.get().getRespuesta(), ConformidadDto.class);
        }

        Ejecucion ejecucion = ejecucionRepo.findById(ejecucionId)
                .orElseThrow(() -> new NoEncontradoException(
                        "ejecución " + ejecucionId + " no existe"));

        if (ejecucion.getOt().getEstado() != OtEstado.PENDIENTE_CONFORMIDAD) {
            throw new ConflictoException("conformidad_conflicto",
                    "la OT no está en pendiente_conformidad",
                    ejecucion.getOt().getEstado());
        }
        if (conformidadRepo.existsByEjecucionId(ejecucionId)) {
            throw new ConflictoException("conformidad_conflicto",
                    "ya existe conformidad para esta ejecución");
        }

        boolean exigeFirma = request.resultado() == ConformidadResultado.CONFORME
                || request.resultado() == ConformidadResultado.CONFORME_CON_OBSERVACIONES;
        boolean exigeComentario = request.resultado() == ConformidadResultado.SIN_FIRMA
                || request.resultado() == ConformidadResultado.NO_CONFORME;

        if (exigeFirma && (request.firmaBase64() == null || request.firmaBase64().isBlank())) {
            throw new ReglaNegocioException("solicitud_invalida",
                    "firma_base64 es obligatorio para resultado " + request.resultado().value());
        }
        if (exigeComentario && (request.comentario() == null
                || request.comentario().isBlank())) {
            throw new ReglaNegocioException("solicitud_invalida",
                    "comentario es obligatorio para resultado " + request.resultado().value());
        }

        String firmaStoragePath = null;
        if (exigeFirma) {
            firmaStoragePath = almacen.guardar(decodificarFirma(request.firmaBase64()), null);
        }

        ConformidadCliente conformidad = new ConformidadCliente();
        conformidad.setEjecucion(ejecucion);
        conformidad.setFirmanteNombre(request.firmanteNombre());
        conformidad.setFirmanteCargo(request.firmanteCargo());
        conformidad.setResultado(request.resultado());
        conformidad.setComentario(request.comentario());
        conformidad.setFirmaStoragePath(firmaStoragePath);
        conformidad.setRegistradaPor(usuarioRepo.findById(admin.getSub()).orElse(null));
        try {
            conformidad = conformidadRepo.saveAndFlush(conformidad);
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictoException("conformidad_conflicto",
                    "ya existe conformidad para esta ejecución");
        }

        ConformidadDto dto = mapear(conformidad);
        guardarIdempotencia(idempotencyKey, admin, dto);
        return dto;
    }

    private ConformidadDto mapear(ConformidadCliente c) {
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

    private byte[] decodificarFirma(String firmaBase64) {
        String base64 = firmaBase64;
        int coma = base64.indexOf(',');
        if (base64.startsWith("data:") && coma > 0) {
            base64 = base64.substring(coma + 1);
        }
        try {
            return Base64.getDecoder().decode(base64.getBytes(StandardCharsets.US_ASCII));
        } catch (IllegalArgumentException ex) {
            throw new ReglaNegocioException("solicitud_invalida",
                    "firma_base64 no es base64 válido");
        }
    }

    private void guardarIdempotencia(String clave, SessionUser admin, ConformidadDto dto) {
        Idempotencia idem = new Idempotencia();
        idem.setId(new IdempotenciaId(ENDPOINT, clave));
        idem.setActor(usuarioRepo.findById(admin.getSub()).orElse(null));
        idem.setRespuesta(JSON.writeValueAsString(dto));
        idem.setCreadaEn(Instant.now());
        try {
            idemRepo.saveAndFlush(idem);
        } catch (DataIntegrityViolationException ex) {
            // Otra petición con la misma clave gano la carrera: se ignora.
        }
    }
}
