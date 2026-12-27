package com.fieldflow.backend.ot;

import com.fieldflow.backend.auth.SessionUser;
import com.fieldflow.backend.catalogo.ChecklistPlantilla;
import com.fieldflow.backend.catalogo.ChecklistPlantillaRepository;
import com.fieldflow.backend.catalogo.EquipoRepository;
import com.fieldflow.backend.conformidad.ConformidadCliente;
import com.fieldflow.backend.conformidad.ConformidadClienteRepository;
import com.fieldflow.backend.conformidad.ConformidadResultado;
import com.fieldflow.backend.ejecucion.ChecklistRespuesta;
import com.fieldflow.backend.ejecucion.ChecklistRespuestaRepository;
import com.fieldflow.backend.ejecucion.Ejecucion;
import com.fieldflow.backend.ejecucion.EjecucionRepository;
import com.fieldflow.backend.ejecucion.TipoChecklistItem;
import com.fieldflow.backend.error.AgendaConflictoException;
import com.fieldflow.backend.error.EstadoConflictoException;
import com.fieldflow.backend.error.IdempotenciaConflictoException;
import com.fieldflow.backend.error.NoEncontradoException;
import com.fieldflow.backend.error.ReglaNegocioException;
import com.fieldflow.backend.error.TransicionInvalidaException;
import com.fieldflow.backend.idempotencia.Idempotencia;
import com.fieldflow.backend.idempotencia.IdempotenciaId;
import com.fieldflow.backend.idempotencia.IdempotenciaRepository;
import com.fieldflow.backend.user.Rol;
import com.fieldflow.backend.user.Usuario;
import com.fieldflow.backend.user.UsuarioRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

/**
 * Comando transaccional de transición. Espejo de `transicionar_ot()` en
 * schema.sql: matriz de eventos, guarda de rol, efectos secundarios,
 * historial append-only e idempotencia.
 */
@Service
@RequiredArgsConstructor
public class TransicionService {

    static final String ENDPOINT = "transiciones";
    private static final ObjectMapper JSON = new ObjectMapper();

    private final OrdenTrabajoRepository ordenRepo;
    private final AsignacionRepository asignacionRepo;
    private final HistorialRepository historialRepo;
    private final UsuarioRepository usuarioRepo;
    private final EjecucionRepository ejecucionRepo;
    private final ChecklistRespuestaRepository checklistRepo;
    private final ChecklistPlantillaRepository plantillaRepo;
    private final ConformidadClienteRepository conformidadRepo;
    private final EquipoRepository equipoRepo;
    private final IdempotenciaRepository idemRepo;
    private final OtService otService;

    @Transactional
    public OTDetalle transicionar(UUID otId, TransicionRequest req,
            String idempotencyKey, SessionUser actor) {

        Optional<Idempotencia> previo =
                idemRepo.findByIdEndpointAndIdClave(ENDPOINT, idempotencyKey);
        if (previo.isPresent()) {
            OTDetalle guardada = JSON.readValue(previo.get().getRespuesta(), OTDetalle.class);
            if (!guardada.id().equals(otId)) {
                throw new IdempotenciaConflictoException(
                        "Idempotency-Key reutilizada con otra OT");
            }
            return guardada;
        }

        OrdenTrabajo ot = ordenRepo.findByIdForUpdate(otId)
                .orElseThrow(() -> new NoEncontradoException("OT " + otId + " no existe"));

        if (ot.getEstado() != req.estadoEsperado()) {
            throw new EstadoConflictoException(req.estadoEsperado(), ot.getEstado());
        }

        OtEstado nuevo = TransicionEvento.estadoNuevo(req.evento(), ot.getEstado())
                .orElseThrow(() -> new TransicionInvalidaException(
                        "el evento " + req.evento().value()
                                + " no corresponde al estado " + ot.getEstado().value()));

        if (req.evento().exigeMotivo() && esBlanco(req.motivo())) {
            throw new TransicionInvalidaException(
                    "el evento " + req.evento().value() + " exige motivo");
        }

        if (req.evento().esDeCampo()) {
            if (!esDueno(otId, actor)) {
                throw new AccessDeniedException("El usuario no tiene permiso sobre el recurso");
            }
        } else if (actor.getRol() != Rol.ADMIN) {
            throw new AccessDeniedException("El usuario no tiene permiso sobre el recurso");
        }

        UUID ejecucionAfectada = aplicarEfectos(ot, req, actor);

        ot.setEstado(nuevo);
        ot.setEstadoActualizadoEn(Instant.now());
        ordenRepo.save(ot);

        HistorialEstadoOt historial = new HistorialEstadoOt();
        historial.setOt(ot);
        historial.setEstadoAnterior(req.estadoEsperado());
        historial.setEstadoNuevo(nuevo);
        historial.setEvento(req.evento().value());
        historial.setMotivo(req.motivo());
        historial.setActor(usuarioRepo.findById(actor.getSub()).orElse(null));
        historial.setPayload(ejecucionAfectada == null
                ? "{}"
                : "{\"ejecucion_id\":\"" + ejecucionAfectada + "\"}");
        historial.setOcurridoEn(Instant.now());
        historialRepo.save(historial);

        OTDetalle detalle = otService.construirDetalle(ot);
        guardarIdempotencia(idempotencyKey, actor, detalle);
        return detalle;
    }

    // ------------------------------------------------------------------
    // Efectos secundarios (atómicos con el cambio de estado)
    // ------------------------------------------------------------------

    private UUID aplicarEfectos(OrdenTrabajo ot, TransicionRequest req, SessionUser actor) {
        TransicionPayload payload = req.payload() == null
                ? new TransicionPayload(null, null, null, null)
                : req.payload();

        switch (req.evento()) {
            case ASIGNAR -> {
                asignarTecnico(ot, payload.tecnicoId(),
                        payload.ventanaInicio(), payload.ventanaFin());
                return null;
            }
            case CONFIRMAR_AGENDA -> {
                asignarTecnico(ot, payload.tecnicoId(),
                        payload.ventanaInicio() == null ? ot.getVentanaInicio()
                                : payload.ventanaInicio(),
                        payload.ventanaFin() == null ? ot.getVentanaFin()
                                : payload.ventanaFin());
                return null;
            }
            case MOVER_AGENDA -> {
                AsignacionOt actual = asignacionRepo
                        .findByOtIdAndActivaTrue(ot.getId()).stream()
                        .filter(AsignacionOt::isEsDueno)
                        .findFirst()
                        .orElseThrow(() -> new TransicionInvalidaException(
                                "no hay asignación activa para mover"));
                asignarTecnico(ot,
                        payload.tecnicoId() == null ? actual.getTecnico().getId()
                                : payload.tecnicoId(),
                        payload.ventanaInicio() == null ? actual.getVentanaInicio()
                                : payload.ventanaInicio(),
                        payload.ventanaFin() == null ? actual.getVentanaFin()
                                : payload.ventanaFin());
                return null;
            }
            case QUITAR_ULTIMO_TECNICO -> {
                desactivarAsignaciones(ot.getId());
                return null;
            }
            case INICIAR_VIAJE -> {
                return null;
            }
            case INICIAR_TRABAJO -> {
                Usuario tecnico = tecnicoDueno(ot.getId()).orElseThrow(
                        () -> new TransicionInvalidaException(
                                "no hay técnico dueño activo para iniciar trabajo"));
                if (ejecucionRepo.findByOtIdAndCerradaEnIsNull(ot.getId()).isPresent()) {
                    throw new TransicionInvalidaException(
                            "ya existe una ejecución abierta para la OT");
                }
                return crearEjecucion(ot, tecnico);
            }
            case COMPLETAR_TRABAJO -> {
                Ejecucion abierta = ejecucionRepo.findByOtIdAndCerradaEnIsNull(ot.getId())
                        .orElseThrow(() -> new TransicionInvalidaException(
                                "no hay ejecución abierta para completar"));
                validarTrabajoParaConformidad(abierta);
                abierta.setCerradaEn(Instant.now());
                ejecucionRepo.save(abierta);
                return abierta.getId();
            }
            case RECHAZO_CONFORMIDAD -> {
                Ejecucion ultima = ultimaEjecucion(ot.getId());
                ConformidadCliente conformidad = conformidadRepo
                        .findByEjecucionId(ultima.getId())
                        .orElseThrow(() -> new ReglaNegocioException(
                                "conformidad_conflicto",
                                "el rechazo requiere una conformidad no_conforme", 400));
                if (conformidad.getResultado() != ConformidadResultado.NO_CONFORME) {
                    throw new ReglaNegocioException("conformidad_conflicto",
                            "el rechazo requiere una conformidad no_conforme", 400);
                }
                Usuario tecnico = tecnicoDueno(ot.getId())
                        .orElseGet(() -> ultima.getTecnico());
                return crearEjecucion(ot, tecnico);
            }
            case REPROGRAMAR -> {
                if (payload.ventanaInicio() == null || payload.ventanaFin() == null) {
                    throw new TransicionInvalidaException(
                            "reprogramar exige ventana_inicio y ventana_fin");
                }
                if (!payload.ventanaFin().isAfter(payload.ventanaInicio())) {
                    throw new TransicionInvalidaException(
                            "ventana inválida: fin debe ser mayor que inicio");
                }
                desactivarAsignaciones(ot.getId());
                cerrarEjecucionAbierta(ot.getId());
                ot.setVentanaInicio(payload.ventanaInicio());
                ot.setVentanaFin(payload.ventanaFin());
                return null;
            }
            case CANCELAR -> {
                desactivarAsignaciones(ot.getId());
                cerrarEjecucionAbierta(ot.getId());
                return null;
            }
            case FINALIZAR -> {
                return cerrarOT(ot, req.motivo(), false);
            }
            case CIERRE_SIN_FIRMA -> {
                return cerrarOT(ot, req.motivo(), true);
            }
            default -> throw new TransicionInvalidaException("evento no soportado");
        }
    }

    private UUID cerrarOT(OrdenTrabajo ot, String motivo, boolean sinFirma) {
        Ejecucion ultima = ultimaEjecucion(ot.getId());
        validarCierreEjecucion(ultima);
        ConformidadCliente conformidad = conformidadRepo
                .findByEjecucionId(ultima.getId())
                .orElseThrow(() -> new ReglaNegocioException(
                        "evidencia_incompleta", "se requiere conformidad registrada", 400));
        if (sinFirma && conformidad.getResultado() != ConformidadResultado.SIN_FIRMA) {
            throw new ReglaNegocioException("conformidad_conflicto",
                    "cierre_sin_firma requiere conformidad sin_firma", 400);
        }
        ConformidadResultado resultado = conformidad.getResultado();
        if (!sinFirma
                && (resultado == ConformidadResultado.SIN_FIRMA
                        || resultado == ConformidadResultado.NO_CONFORME)
                && esBlanco(motivo)) {
            throw new TransicionInvalidaException(
                    "finalizar con conformidad " + resultado.value() + " exige motivo");
        }
        if (ultima.getCerradaEn() == null) {
            ultima.setCerradaEn(Instant.now());
            ejecucionRepo.save(ultima);
        }
        ot.getEquipo().setUltimoMantenimientoAt(Instant.now());
        equipoRepo.save(ot.getEquipo());
        return ultima.getId();
    }

    private void asignarTecnico(OrdenTrabajo ot, UUID tecnicoId,
            Instant ventanaInicio, Instant ventanaFin) {
        if (tecnicoId == null || ventanaInicio == null || ventanaFin == null) {
            throw new TransicionInvalidaException(
                    "asignación incompleta: se requieren tecnico_id, ventana_inicio y ventana_fin");
        }
        if (!ventanaFin.isAfter(ventanaInicio)) {
            throw new TransicionInvalidaException(
                    "ventana inválida: fin debe ser mayor que inicio");
        }
        Usuario tecnico = usuarioRepo.findById(tecnicoId)
                .filter(Usuario::isActivo)
                .filter(u -> u.getRol() == Rol.TECNICO)
                .orElseThrow(() -> new TransicionInvalidaException(
                        "técnico inexistente, inactivo o sin rol tecnico"));
        if (!asignacionRepo
                .buscarSolapamiento(tecnicoId, ventanaInicio, ventanaFin, ot.getId())
                .isEmpty()) {
            throw new AgendaConflictoException();
        }
        desactivarAsignaciones(ot.getId());
        AsignacionOt asignacion = new AsignacionOt();
        asignacion.setOt(ot);
        asignacion.setTecnico(tecnico);
        asignacion.setEsDueno(true);
        asignacion.setVentanaInicio(ventanaInicio);
        asignacion.setVentanaFin(ventanaFin);
        asignacion.setActiva(true);
        asignacionRepo.save(asignacion);
        ot.setVentanaInicio(ventanaInicio);
        ot.setVentanaFin(ventanaFin);
    }

    private void desactivarAsignaciones(UUID otId) {
        asignacionRepo.findByOtIdAndActivaTrue(otId).forEach(a -> {
            a.setActiva(false);
            asignacionRepo.save(a);
        });
    }

    private void cerrarEjecucionAbierta(UUID otId) {
        ejecucionRepo.findByOtIdAndCerradaEnIsNull(otId).ifPresent(e -> {
            e.setCerradaEn(Instant.now());
            ejecucionRepo.save(e);
        });
    }

    private UUID crearEjecucion(OrdenTrabajo ot, Usuario tecnico) {
        if (tecnico == null) {
            throw new TransicionInvalidaException("la ejecución requiere un técnico");
        }
        ChecklistPlantilla plantilla = plantillaRepo
                .findByTipoServicioIdAndActivaTrueOrderByVersionDesc(
                        ot.getTipoServicio().getId())
                .stream().findFirst()
                .orElseThrow(() -> new TransicionInvalidaException(
                        "no hay plantilla de checklist activa para el tipo de servicio"));
        int numero = ejecucionRepo.findByOtIdOrderByNumeroEjecucionAsc(ot.getId()).stream()
                .mapToInt(Ejecucion::getNumeroEjecucion)
                .max().orElse(0) + 1;

        Ejecucion ejecucion = new Ejecucion();
        ejecucion.setOt(ot);
        ejecucion.setTecnico(tecnico);
        ejecucion.setNumeroEjecucion(numero);
        ejecucion.setIniciadaEn(Instant.now());
        ejecucionRepo.save(ejecucion);
        ejecucionRepo.flush();

        List<PlantillaItem> items = parsearPlantilla(plantilla.getItems());
        if (items.isEmpty()) {
            throw new TransicionInvalidaException(
                    "no hay plantilla de checklist activa para el tipo de servicio");
        }
        for (PlantillaItem item : items) {
            ChecklistRespuesta respuesta = new ChecklistRespuesta();
            respuesta.setEjecucion(ejecucion);
            respuesta.setItemId(item.id());
            respuesta.setEtiqueta(item.etiqueta());
            respuesta.setTipo(item.tipo() == null ? TipoChecklistItem.BOOLEANO
                    : TipoChecklistItem.from(item.tipo()));
            respuesta.setCompletado(false);
            checklistRepo.save(respuesta);
        }
        return ejecucion.getId();
    }

    private void validarTrabajoParaConformidad(Ejecucion ejecucion) {
        List<ChecklistRespuesta> items =
                checklistRepo.findByEjecucionIdOrderByItemIdAsc(ejecucion.getId());
        if (items.isEmpty()) {
            throw new ReglaNegocioException("evidencia_incompleta",
                    "la ejecución no tiene checklist", 400);
        }
        long completados = items.stream().filter(ChecklistRespuesta::isCompletado).count();
        if (completados != items.size()) {
            throw new ReglaNegocioException("evidencia_incompleta",
                    "checklist incompleto: " + completados + " de " + items.size()
                            + " ítems", 400);
        }
        long naSinJustificar = items.stream()
                .filter(i -> i.getResultado() != null
                        && "N/A".equalsIgnoreCase(i.getResultado().trim())
                        && (i.getObservacion() == null || i.getObservacion().isBlank()))
                .count();
        if (naSinJustificar > 0) {
            throw new ReglaNegocioException("evidencia_incompleta",
                    "hay " + naSinJustificar + " ítem(s) N/A sin justificación", 400);
        }
        boolean tieneNota = (ejecucion.getNotas() != null && !ejecucion.getNotas().isBlank())
                || (ejecucion.getObservaciones() != null
                        && !ejecucion.getObservaciones().isBlank());
        if (!tieneNota) {
            throw new ReglaNegocioException("evidencia_incompleta",
                    "se requiere al menos una nota u observación", 400);
        }
    }

    private void validarCierreEjecucion(Ejecucion ejecucion) {
        validarTrabajoParaConformidad(ejecucion);
        if (!conformidadRepo.existsByEjecucionId(ejecucion.getId())) {
            throw new ReglaNegocioException("evidencia_incompleta",
                    "se requiere conformidad registrada", 400);
        }
    }

    private Ejecucion ultimaEjecucion(UUID otId) {
        return ejecucionRepo.findFirstByOtIdOrderByNumeroEjecucionDesc(otId)
                .orElseThrow(() -> new TransicionInvalidaException(
                        "no hay ejecución para finalizar"));
    }

    private Optional<Usuario> tecnicoDueno(UUID otId) {
        return asignacionRepo.findByOtIdAndActivaTrue(otId).stream()
                .filter(AsignacionOt::isEsDueno)
                .map(AsignacionOt::getTecnico)
                .findFirst();
    }

    private boolean esDueno(UUID otId, SessionUser actor) {
        return asignacionRepo.findByTecnicoIdAndActivaTrue(actor.getSub()).stream()
                .anyMatch(a -> a.getOt().getId().equals(otId) && a.isEsDueno());
    }

    private void guardarIdempotencia(String clave, SessionUser actor, OTDetalle detalle) {
        Idempotencia idem = new Idempotencia();
        idem.setId(new IdempotenciaId(ENDPOINT, clave));
        idem.setActor(usuarioRepo.findById(actor.getSub()).orElse(null));
        idem.setRespuesta(JSON.writeValueAsString(detalle));
        idem.setCreadaEn(Instant.now());
        try {
            idemRepo.saveAndFlush(idem);
        } catch (DataIntegrityViolationException ex) {
            // Otra petición con la misma clave gano la carrera: se ignora.
        }
    }

    private static boolean esBlanco(String texto) {
        return texto == null || texto.isBlank();
    }

    private List<PlantillaItem> parsearPlantilla(String json) {
        try {
            return JSON.readValue(json, new TypeReference<List<PlantillaItem>>() { });
        } catch (RuntimeException ex) {
            return List.of();
        }
    }

    private record PlantillaItem(String id, String etiqueta, String tipo) {
    }
}
