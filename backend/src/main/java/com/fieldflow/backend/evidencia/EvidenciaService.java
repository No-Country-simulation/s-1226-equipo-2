package com.fieldflow.backend.evidencia;

import com.fieldflow.backend.auth.SessionUser;
import com.fieldflow.backend.ejecucion.Ejecucion;
import com.fieldflow.backend.ejecucion.EjecucionRepository;
import com.fieldflow.backend.error.NoEncontradoException;
import com.fieldflow.backend.error.ReglaNegocioException;
import com.fieldflow.backend.ot.AsignacionRepository;
import com.fieldflow.backend.user.Rol;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import javax.imageio.ImageIO;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class EvidenciaService {

    /** Límite de tamaño del archivo (contract: 413). */
    static final long MAX_BYTES = 10L * 1024 * 1024;

    private final EjecucionRepository ejecucionRepo;
    private final EvidenciaFotoRepository evidenciaRepo;
    private final AsignacionRepository asignacionRepo;
    private final AlmacenEvidencias almacen;

    @Transactional
    public EvidenciaDto subir(UUID ejecucionId, MultipartFile archivo,
            String capturadaEn, String sha256Declarado, String idempotencyKey,
            SessionUser user) throws IOException {

        Optional<EvidenciaFoto> previa = evidenciaRepo.findByIdempotencyKey(idempotencyKey);
        byte[] bytes = archivo.getBytes();
        String hash = AlmacenEvidencias.sha256(bytes);
        if (previa.isPresent()) {
            if (!hash.equals(previa.get().getSha256())) {
                throw new ReglaNegocioException("idempotencia_conflicto",
                        "Idempotency-Key ya usada con otro contenido", 409);
            }
            return mapear(previa.get());
        }

        Ejecucion ejecucion = ejecucionRepo.findById(ejecucionId)
                .orElseThrow(() -> new NoEncontradoException(
                        "ejecución " + ejecucionId + " no existe"));
        if (ejecucion.getCerradaEn() != null) {
            throw new ReglaNegocioException("ejecucion_cerrada",
                    "la ejecución ya está cerrada", 409);
        }
        boolean esDueno = asignacionRepo.existsByOtIdAndTecnicoIdAndEsDuenoTrueAndActivaTrue(
                ejecucion.getOt().getId(), user.getSub());
        if (!esDueno) {
            throw new ReglaNegocioException("prohibido",
                    "solo el técnico dueño puede subir evidencias", 403);
        }
        if (bytes.length == 0) {
            throw new ReglaNegocioException("solicitud_invalida", "el archivo está vacío");
        }
        if (bytes.length > MAX_BYTES) {
            throw new ReglaNegocioException("archivo_demasiado_grande",
                    "el archivo supera el límite de 10 MB", 413);
        }

        // Deduplicar archivo idéntico en la misma ejecución (contract: sha256).
        Optional<EvidenciaFoto> existente =
                evidenciaRepo.findByEjecucionIdAndSha256(ejecucionId, hash);
        if (existente.isPresent()) {
            return mapear(existente.get());
        }

        EvidenciaFoto evidencia = new EvidenciaFoto();
        evidencia.setEjecucion(ejecucion);
        evidencia.setStoragePath(almacen.guardar(bytes, hash));
        evidencia.setMimeType(archivo.getContentType() == null
                || archivo.getContentType().isBlank()
                ? "application/octet-stream"
                : archivo.getContentType());
        evidencia.setBytes(bytes.length);
        evidencia.setSha256(hash);
        evidencia.setCapturadaEn(parseInstant(capturadaEn));
        evidencia.setIdempotencyKey(idempotencyKey);
        rellenarDimensiones(evidencia, bytes);

        try {
            evidencia = evidenciaRepo.saveAndFlush(evidencia);
        } catch (DataIntegrityViolationException ex) {
            // Otra petición con la misma clave gano la carrera.
            EvidenciaFoto ganadora = evidenciaRepo.findByIdempotencyKey(idempotencyKey)
                    .orElseThrow(() -> new ReglaNegocioException(
                            "idempotencia_conflicto",
                            "Idempotency-Key ya usada con otro contenido", 409));
            if (!hash.equals(ganadora.getSha256())) {
                throw new ReglaNegocioException("idempotencia_conflicto",
                        "Idempotency-Key ya usada con otro contenido", 409);
            }
            return mapear(ganadora);
        }
        return mapear(evidencia);
    }

    private void rellenarDimensiones(EvidenciaFoto evidencia, byte[] bytes) {
        try {
            BufferedImage imagen = ImageIO.read(new ByteArrayInputStream(bytes));
            if (imagen != null) {
                evidencia.setAncho(imagen.getWidth());
                evidencia.setAlto(imagen.getHeight());
            }
        } catch (IOException ex) {
            // Sin dimensiones si el archivo no es una imagen legible.
        }
    }

    private Instant parseInstant(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        try {
            return Instant.parse(valor);
        } catch (RuntimeException ex) {
            throw new ReglaNegocioException("solicitud_invalida",
                    "capturada_en debe ser una fecha ISO-8601");
        }
    }

    private EvidenciaDto mapear(EvidenciaFoto e) {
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

    public record EvidenciaArchivo(byte[] bytes, String mimeType) {
    }

    @Transactional(readOnly = true)
    public EvidenciaArchivo descargar(UUID evidenciaId, SessionUser user) {
        EvidenciaFoto evidencia = evidenciaRepo.findById(evidenciaId)
                .orElseThrow(() -> new NoEncontradoException(
                        "evidencia " + evidenciaId + " no existe"));
        UUID otId = evidencia.getEjecucion().getOt().getId();
        if (user.getRol() != Rol.ADMIN && !esAsignado(otId, user)) {
            throw new AccessDeniedException("El usuario no tiene permiso sobre el recurso");
        }
        byte[] bytes = almacen.leer(evidencia.getStoragePath())
                .orElseThrow(() -> new NoEncontradoException(
                        "archivo de evidencia " + evidenciaId + " no disponible"));
        String mime = (evidencia.getMimeType() == null || evidencia.getMimeType().isBlank())
                ? "application/octet-stream"
                : evidencia.getMimeType();
        return new EvidenciaArchivo(bytes, mime);
    }

    private boolean esAsignado(UUID otId, SessionUser user) {
        return asignacionRepo.findByTecnicoIdAndActivaTrue(user.getSub()).stream()
                .anyMatch(a -> a.getOt().getId().equals(otId));
    }
}
