package com.fieldflow.backend.ot;

import com.fieldflow.backend.catalogo.ChecklistPlantilla;
import com.fieldflow.backend.catalogo.ChecklistPlantillaRepository;
import com.fieldflow.backend.catalogo.Cliente;
import com.fieldflow.backend.catalogo.ClienteRepository;
import com.fieldflow.backend.catalogo.Equipo;
import com.fieldflow.backend.catalogo.EquipoRepository;
import com.fieldflow.backend.catalogo.Sede;
import com.fieldflow.backend.catalogo.SedeRepository;
import com.fieldflow.backend.catalogo.TipoServicio;
import com.fieldflow.backend.catalogo.TipoServicioRepository;
import com.fieldflow.backend.ejecucion.EjecucionDto;
import com.fieldflow.backend.ejecucion.EjecucionMapper;
import com.fieldflow.backend.ejecucion.EjecucionRepository;
import com.fieldflow.backend.error.AgendaConflictoException;
import com.fieldflow.backend.error.NoEncontradoException;
import com.fieldflow.backend.error.ReglaNegocioException;
import com.fieldflow.backend.idempotencia.Idempotencia;
import com.fieldflow.backend.idempotencia.IdempotenciaId;
import com.fieldflow.backend.idempotencia.IdempotenciaRepository;
import com.fieldflow.backend.user.Usuario;
import com.fieldflow.backend.user.UsuarioRepository;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

@Service
@RequiredArgsConstructor
public class OtService {

    static final String ENDPOINT_CREAR = "POST /ots";
    private static final ObjectMapper JSON = new ObjectMapper();

    private final OrdenTrabajoRepository ordenRepo;
    private final AsignacionRepository asignacionRepo;
    private final HistorialRepository historialRepo;
    private final ClienteRepository clienteRepo;
    private final SedeRepository sedeRepo;
    private final EquipoRepository equipoRepo;
    private final TipoServicioRepository tipoRepo;
    private final ChecklistPlantillaRepository plantillaRepo;
    private final EjecucionRepository ejecucionRepo;
    private final UsuarioRepository usuarioRepo;
    private final IdempotenciaRepository idemRepo;
    private final OtMapper mapper;
    private final EjecucionMapper ejecucionMapper;

    @Transactional(readOnly = true)
    public PaginaOTResumen listar(UUID tecnicoId, OtFiltros filtros, int page, int pageSize) {
        Page<OrdenTrabajo> found = ordenRepo.findAll(
                construirSpec(tecnicoId, filtros),
                PageRequest.of(page - 1, pageSize, Sort.by(Sort.Direction.ASC, "ventanaInicio")));
        List<OTResumen> items = found.getContent().stream().map(mapper::toResumen).toList();
        return new PaginaOTResumen(items, page, pageSize, found.getTotalElements());
    }

    @Transactional(readOnly = true)
    public OTDetalle obtener(UUID otId, com.fieldflow.backend.auth.SessionUser user) {
        OrdenTrabajo ot = ordenRepo.findById(otId)
                .orElseThrow(() -> new NoEncontradoException("OT " + otId + " no existe"));
        if (!esAdmin(user) && !esAsignado(otId, user)) {
            throw new AccessDeniedException("El usuario no tiene permiso sobre el recurso");
        }
        return construirDetalle(ot);
    }

    @Transactional
    public OTDetalle crearOt(OtCrearRequest req, String idempotencyKey,
            com.fieldflow.backend.auth.SessionUser actor) {
        Optional<Idempotencia> previo =
                idemRepo.findByIdEndpointAndIdClave(ENDPOINT_CREAR, idempotencyKey);
        if (previo.isPresent()) {
            return JSON.readValue(previo.get().getRespuesta(), OTDetalle.class);
        }

        validarCoherencia(req);
        if (req.tecnicoId() != null) {
            validarAgenda(req.tecnicoId(), req.ventanaInicio(), req.ventanaFin(), null);
        }

        OrdenTrabajo ot = new OrdenTrabajo();
        ot.setCodigo(siguienteCodigo());
        ot.setCliente(clienteRepo.findById(req.clienteId())
                .orElseThrow(() -> new NoEncontradoException("cliente no existe")));
        ot.setSede(sedeRepo.findById(req.sedeId())
                .orElseThrow(() -> new NoEncontradoException("sede no existe")));
        ot.setEquipo(equipoRepo.findById(req.equipoId())
                .orElseThrow(() -> new NoEncontradoException("equipo no existe")));
        ot.setTipoServicio(tipoRepo.findById(req.tipoServicioId())
                .orElseThrow(() -> new NoEncontradoException("tipo_servicio no existe")));
        ot.setPrioridad(req.prioridad());
        ot.setEstado(OtEstado.PENDIENTE);
        ot.setDescripcion(req.descripcion());
        ot.setVentanaInicio(req.ventanaInicio());
        ot.setVentanaFin(req.ventanaFin());
        ot.setDuracionMin(req.duracionMin() == null ? 60 : req.duracionMin());
        try {
            ordenRepo.save(ot);
            ordenRepo.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new ReglaNegocioException("codigo_conflicto",
                    "no se pudo generar un codigo unico, reintente", 409);
        }

        registrarHistorial(ot, null, OtEstado.PENDIENTE, "crear",
                "OT creada", actor);

        if (req.tecnicoId() != null) {
            Usuario tecnico = usuarioRepo.findById(req.tecnicoId())
                    .orElseThrow(() -> new NoEncontradoException("tecnico no existe"));
            AsignacionOt asignacion = new AsignacionOt();
            asignacion.setOt(ot);
            asignacion.setTecnico(tecnico);
            asignacion.setEsDueno(true);
            asignacion.setVentanaInicio(req.ventanaInicio());
            asignacion.setVentanaFin(req.ventanaFin());
            asignacion.setActiva(true);
            asignacionRepo.save(asignacion);
        }

        OTDetalle detalle = construirDetalle(ot);
        guardarIdempotencia(ENDPOINT_CREAR, idempotencyKey, actor, detalle);
        return detalle;
    }

    // ------------------------------------------------------------------
    // Internos
    // ------------------------------------------------------------------

    private void validarCoherencia(OtCrearRequest req) {
        if (!req.ventanaFin().isAfter(req.ventanaInicio())) {
            throw new ReglaNegocioException("solicitud_invalida",
                    "ventana_fin debe ser posterior a ventana_inicio");
        }
        Cliente cliente = clienteRepo.findById(req.clienteId())
                .orElseThrow(() -> new NoEncontradoException("cliente no existe"));
        Sede sede = sedeRepo.findById(req.sedeId())
                .orElseThrow(() -> new NoEncontradoException("sede no existe"));
        if (!sede.getCliente().getId().equals(cliente.getId())) {
            throw new ReglaNegocioException("solicitud_invalida",
                    "la sede no pertenece al cliente indicado");
        }
        Equipo equipo = equipoRepo.findById(req.equipoId())
                .orElseThrow(() -> new NoEncontradoException("equipo no existe"));
        if (!equipo.getSede().getId().equals(sede.getId())) {
            throw new ReglaNegocioException("solicitud_invalida",
                    "el equipo no pertenece a la sede indicada");
        }
        TipoServicio tipo = tipoRepo.findById(req.tipoServicioId())
                .orElseThrow(() -> new NoEncontradoException("tipo_servicio no existe"));
        if (!tipo.isActivo()) {
            throw new ReglaNegocioException("solicitud_invalida",
                    "tipo_servicio inactivo");
        }
    }

    private void validarAgenda(UUID tecnicoId, java.time.Instant inicio,
            java.time.Instant fin, UUID excluirOtId) {
        if (!asignacionRepo.buscarSolapamiento(tecnicoId, inicio, fin, excluirOtId).isEmpty()) {
            throw new AgendaConflictoException();
        }
    }

    private void registrarHistorial(OrdenTrabajo ot, OtEstado anterior, OtEstado nuevo,
            String evento, String motivo, com.fieldflow.backend.auth.SessionUser actor) {
        HistorialEstadoOt h = new HistorialEstadoOt();
        h.setOt(ot);
        h.setEstadoAnterior(anterior);
        h.setEstadoNuevo(nuevo);
        h.setEvento(evento);
        h.setMotivo(motivo);
        if (actor != null) {
            h.setActor(usuarioRepo.findById(actor.getSub()).orElse(null));
        }
        h.setOcurridoEn(java.time.Instant.now());
        historialRepo.save(h);
    }

    private String siguienteCodigo() {
        String prefijo = "OT-" + java.time.Year.now().getValue() + "-";
        String ultima = ordenRepo.findTopByCodigoStartingWithOrderByCodigoDesc(prefijo)
                .map(OrdenTrabajo::getCodigo)
                .orElse(prefijo + "0000");
        int n = Integer.parseInt(ultima.substring(prefijo.length())) + 1;
        return prefijo + String.format("%04d", n);
    }

    private void guardarIdempotencia(String endpoint, String clave,
            com.fieldflow.backend.auth.SessionUser actor, Object respuesta) {
        Idempotencia idem = new Idempotencia();
        idem.setId(new IdempotenciaId(endpoint, clave));
        idem.setActor(usuarioRepo.findById(actor.getSub()).orElse(null));
        idem.setRespuesta(JSON.writeValueAsString(respuesta));
        idem.setCreadaEn(java.time.Instant.now());
        try {
            idemRepo.saveAndFlush(idem);
        } catch (DataIntegrityViolationException ex) {
            // Otra petición con la misma clave gano la carrera: se ignora.
        }
    }

    public OTDetalle construirDetalle(OrdenTrabajo ot) {
        List<AsignacionDto> asignaciones = asignacionRepo
                .findByOtIdAndActivaTrue(ot.getId()).stream()
                .map(mapper::toDto)
                .toList();
        List<ChecklistItemDto> plantilla = plantillaDe(ot);
        EjecucionDto ultima = ejecucionRepo
                .findFirstByOtIdOrderByNumeroEjecucionDesc(ot.getId())
                .map(ejecucionMapper::toDto)
                .orElse(null);
        List<HistorialEstadoDto> historial = historialRepo
                .findByOtIdOrderByOcurridoEnDescIdDesc(ot.getId()).stream()
                .map(mapper::toDto)
                .toList();
        return mapper.toDetalle(ot, asignaciones, plantilla, ultima, historial);
    }

    private List<ChecklistItemDto> plantillaDe(OrdenTrabajo ot) {
        return plantillaRepo
                .findByTipoServicioIdAndActivaTrueOrderByVersionDesc(
                        ot.getTipoServicio().getId())
                .stream()
                .findFirst()
                .map(ChecklistPlantilla::getItems)
                .flatMap(items -> {
                    try {
                        return Optional.of(JSON.readValue(items,
                                new TypeReference<List<ChecklistItemDto>>() { }));
                    } catch (RuntimeException ex) {
                        return Optional.<List<ChecklistItemDto>>empty();
                    }
                })
                .orElse(List.of());
    }

    private Specification<OrdenTrabajo> construirSpec(UUID tecnicoId, OtFiltros filtros) {
        Specification<OrdenTrabajo> spec = (root, query, cb) -> cb.conjunction();
        if (tecnicoId != null) {
            spec = spec.and((root, query, cb) -> {
                var sq = query.subquery(UUID.class);
                var a = sq.from(AsignacionOt.class);
                sq.select(a.get("ot").get("id")).where(
                        cb.equal(a.get("ot").get("id"), root.get("id")),
                        cb.equal(a.get("tecnico").get("id"), tecnicoId),
                        cb.isTrue(a.get("activa")));
                return cb.exists(sq);
            });
        }
        if (filtros != null && filtros.estado() != null) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(root.get("estado"), filtros.estado()));
        }
        if (filtros != null && filtros.desde() != null) {
            java.time.Instant desde = filtros.desde().atStartOfDay().toInstant(ZoneOffset.UTC);
            spec = spec.and((root, query, cb) ->
                    cb.greaterThanOrEqualTo(root.get("ventanaInicio"), desde));
        }
        if (filtros != null && filtros.hasta() != null) {
            java.time.Instant hasta = filtros.hasta().plusDays(1)
                    .atStartOfDay().toInstant(ZoneOffset.UTC);
            spec = spec.and((root, query, cb) ->
                    cb.lessThan(root.get("ventanaInicio"), hasta));
        }
        return spec;
    }

    private boolean esAdmin(com.fieldflow.backend.auth.SessionUser user) {
        return user.getRol() == com.fieldflow.backend.user.Rol.ADMIN;
    }

    private boolean esAsignado(UUID otId, com.fieldflow.backend.auth.SessionUser user) {
        return asignacionRepo.findByTecnicoIdAndActivaTrue(user.getSub()).stream()
                .anyMatch(a -> a.getOt().getId().equals(otId));
    }
}
