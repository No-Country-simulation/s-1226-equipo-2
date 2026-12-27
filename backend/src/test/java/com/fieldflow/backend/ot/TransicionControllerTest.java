package com.fieldflow.backend.ot;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
import com.fieldflow.backend.conformidad.ConformidadCliente;
import com.fieldflow.backend.conformidad.ConformidadClienteRepository;
import com.fieldflow.backend.conformidad.ConformidadResultado;
import com.fieldflow.backend.ejecucion.ChecklistRespuesta;
import com.fieldflow.backend.ejecucion.ChecklistRespuestaRepository;
import com.fieldflow.backend.ejecucion.Ejecucion;
import com.fieldflow.backend.ejecucion.EjecucionRepository;
import com.fieldflow.backend.evidencia.EvidenciaFotoRepository;
import com.fieldflow.backend.idempotencia.IdempotenciaRepository;
import com.fieldflow.backend.user.Rol;
import com.fieldflow.backend.user.Usuario;
import com.fieldflow.backend.user.UsuarioRepository;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
class TransicionControllerTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private UsuarioRepository usuarioRepository;
    @Autowired
    private ClienteRepository clienteRepo;
    @Autowired
    private SedeRepository sedeRepo;
    @Autowired
    private EquipoRepository equipoRepo;
    @Autowired
    private TipoServicioRepository tipoRepo;
    @Autowired
    private ChecklistPlantillaRepository plantillaRepo;
    @Autowired
    private OrdenTrabajoRepository ordenRepo;
    @Autowired
    private AsignacionRepository asignacionRepo;
    @Autowired
    private HistorialRepository historialRepo;
    @Autowired
    private EjecucionRepository ejecucionRepo;
    @Autowired
    private ChecklistRespuestaRepository checklistRepo;
    @Autowired
    private EvidenciaFotoRepository evidenciaRepo;
    @Autowired
    private ConformidadClienteRepository conformidadRepo;
    @Autowired
    private IdempotenciaRepository idemRepo;
    @Autowired
    private PasswordEncoder passwordEncoder;

    private UUID tecnicoId;
    private UUID otroTecnicoId;
    private UUID equipoId;

    @BeforeEach
    void seed() {
        conformidadRepo.deleteAll();
        evidenciaRepo.deleteAll();
        checklistRepo.deleteAll();
        ejecucionRepo.deleteAll();
        historialRepo.deleteAll();
        asignacionRepo.deleteAll();
        idemRepo.deleteAll();
        ordenRepo.deleteAll();
        plantillaRepo.deleteAll();
        tipoRepo.deleteAll();
        equipoRepo.deleteAll();
        sedeRepo.deleteAll();
        clienteRepo.deleteAll();
        usuarioRepository.deleteAll();

        usuario("admin@fieldflow.demo", Rol.ADMIN, "Diana Admin");
        tecnicoId = usuario("carlos.tecnico@fieldflow.demo", Rol.TECNICO, "Carlos Mendez");
        otroTecnicoId = usuario("andrea.tecnico@fieldflow.demo", Rol.TECNICO, "Andrea Rios");

        Cliente cliente = new Cliente();
        cliente.setNombre("ACME Retail");
        cliente = clienteRepo.save(cliente);

        Sede sede = new Sede();
        sede.setCliente(cliente);
        sede.setNombre("Sede Centro");
        sede.setDireccion("Calle 10 # 40-20");
        sede.setCiudad("Bogota");
        sede = sedeRepo.save(sede);

        Equipo equipo = new Equipo();
        equipo.setSede(sede);
        equipo.setNombre("Aire 5T");
        equipo.setCriticidad(Prioridad.ALTA);
        equipo = equipoRepo.save(equipo);
        equipoId = equipo.getId();

        TipoServicio tipo = new TipoServicio();
        tipo.setCodigo("MANT");
        tipo.setNombre("Mantenimiento preventivo");
        tipo = tipoRepo.save(tipo);

        ChecklistPlantilla plantilla = new ChecklistPlantilla();
        plantilla.setTipoServicio(tipo);
        plantilla.setItems("[{\"id\":\"i1\",\"etiqueta\":\"Filtro limpio\",\"tipo\":\"booleano\"},"
                + "{\"id\":\"i2\",\"etiqueta\":\"Presion\",\"tipo\":\"numero\"}]");
        plantilla.setActiva(true);
        plantillaRepo.save(plantilla);
    }

    private UUID usuario(String email, Rol rol, String nombre) {
        Usuario u = new Usuario();
        u.setId(UUID.randomUUID());
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode("FieldFlow123!"));
        u.setRol(rol);
        u.setNombre(nombre);
        u.setActivo(true);
        return usuarioRepository.save(u).getId();
    }

    private Cookie login(String email) throws Exception {
        MvcResult login = mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new com.fieldflow.backend.auth.LoginRequest(
                                        email, "FieldFlow123!"))))
                .andExpect(status().isOk())
                .andReturn();
        return login.getResponse().getCookie("fieldflow_session");
    }

    /** Crea una OT en el estado pedido y devuelve su id. */
    private OrdenTrabajo otEn(OtEstado estado, boolean conAsignacion) {
        OrdenTrabajo ot = new OrdenTrabajo();
        ot.setCodigo("OT-2026-" + String.format("%04d", ordenRepo.count() + 100));
        ot.setCliente(clienteRepo.findAll().get(0));
        ot.setSede(sedeRepo.findAll().get(0));
        ot.setEquipo(equipoRepo.findById(equipoId).orElseThrow());
        ot.setTipoServicio(tipoRepo.findAll().get(0));
        ot.setPrioridad(Prioridad.ALTA);
        ot.setEstado(estado);
        ot.setVentanaInicio(Instant.now().plus(2, ChronoUnit.DAYS));
        ot.setVentanaFin(Instant.now().plus(2, ChronoUnit.DAYS).plus(2, ChronoUnit.HOURS));
        ot = ordenRepo.save(ot);

        if (conAsignacion) {
            AsignacionOt asignacion = new AsignacionOt();
            asignacion.setOt(ot);
            asignacion.setTecnico(usuarioRepository.findById(tecnicoId).orElseThrow());
            asignacion.setEsDueno(true);
            asignacion.setVentanaInicio(ot.getVentanaInicio());
            asignacion.setVentanaFin(ot.getVentanaFin());
            asignacion.setActiva(true);
            asignacionRepo.save(asignacion);
        }
        return ot;
    }

    private Ejecucion ejecucionAbierta(OrdenTrabajo ot) {
        Ejecucion ejecucion = new Ejecucion();
        ejecucion.setOt(ot);
        ejecucion.setTecnico(usuarioRepository.findById(tecnicoId).orElseThrow());
        ejecucion.setNumeroEjecucion(1);
        ejecucion.setIniciadaEn(Instant.now());
        ejecucion = ejecucionRepo.save(ejecucion);

        for (String[] item : new String[][] {{"i1", "booleano"}, {"i2", "numero"}}) {
            ChecklistRespuesta r = new ChecklistRespuesta();
            r.setEjecucion(ejecucion);
            r.setItemId(item[0]);
            r.setEtiqueta(item[1]);
            r.setTipo(com.fieldflow.backend.ejecucion.TipoChecklistItem.from(item[1]));
            r.setCompletado(false);
            checklistRepo.save(r);
        }
        return ejecucion;
    }

    private void completarChecklist(Ejecucion ejecucion) {
        checklistRepo.findByEjecucionIdOrderByItemIdAsc(ejecucion.getId()).forEach(r -> {
            r.setCompletado(true);
            r.setResultado(r.getTipo() == com.fieldflow.backend.ejecucion.TipoChecklistItem.NUMERO
                    ? "10" : "OK");
            if (r.getTipo() == com.fieldflow.backend.ejecucion.TipoChecklistItem.NUMERO) {
                r.setValor(new java.math.BigDecimal("10"));
            }
            checklistRepo.save(r);
        });
        ejecucion.setNotas("Trabajo completado");
        ejecucionRepo.save(ejecucion);
    }

    private ConformidadCliente conformidad(Ejecucion ejecucion, ConformidadResultado resultado) {
        ConformidadCliente c = new ConformidadCliente();
        c.setEjecucion(ejecucion);
        c.setResultado(resultado);
        c.setFirmanteNombre("Ana Cliente");
        if (resultado == ConformidadResultado.SIN_FIRMA
                || resultado == ConformidadResultado.NO_CONFORME) {
            c.setComentario("Observación del cliente");
        } else {
            c.setFirmaStoragePath("sha256firma");
        }
        return conformidadRepo.save(c);
    }

    private String transicionJson(String evento, String estadoEsperado, String motivo,
            String payload) {
        return """
                {"evento":"%s","estado_esperado":"%s"%s%s}
                """.formatted(evento, estadoEsperado,
                        motivo == null ? "" : ",\"motivo\":\"" + motivo + "\"",
                        payload == null ? "" : ",\"payload\":" + payload);
    }

    private org.springframework.test.web.servlet.ResultActions transicionar(
            String cookie, UUID otId, String key, String body)
            throws Exception {
        return mockMvc.perform(post("/ots/" + otId + "/transiciones")
                        .cookie(new Cookie("fieldflow_session", cookie))
                        .header("Idempotency-Key", key)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body));
    }

    private String cookieValue(Cookie c) {
        return c.getValue();
    }

    // ------------------------------------------------------------------
    // Tests
    // ------------------------------------------------------------------

    @Test
    void flujoCompletoHastaFinalizada() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");

        OrdenTrabajo ot = otEn(OtEstado.PENDIENTE, false);

        // asignar (admin)
        String payloadAsig = """
                {"tecnico_id":"%s","ventana_inicio":"2027-02-01T10:00:00Z",
                 "ventana_fin":"2027-02-01T12:00:00Z"}
                """.formatted(tecnicoId);
        transicionar(cookieValue(admin), ot.getId(), "t-asig",
                transicionJson("asignar", "pendiente", null, payloadAsig))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("asignada"))
                .andExpect(jsonPath("$.asignaciones[0].tecnico.nombre")
                        .value("Carlos Mendez"));

        // iniciar_viaje (técnico dueño)
        transicionar(cookieValue(tecnico), ot.getId(), "t-viaje",
                transicionJson("iniciar_viaje", "asignada", null, null))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("en_camino"));

        // iniciar_trabajo (técnico dueño) — crea ejecución + snapshot
        transicionar(cookieValue(tecnico), ot.getId(), "t-inicio",
                transicionJson("iniciar_trabajo", "en_camino", null, null))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("en_ejecucion"))
                .andExpect(jsonPath("$.ultima_ejecucion.numero_ejecucion").value(1))
                .andExpect(jsonPath("$.ultima_ejecucion.checklist.length()").value(2))
                .andExpect(jsonPath("$.ultima_ejecucion.checklist[0].completado").value(false));

        // checklist + nota vía repositorio (endpoint PATCH llega en Fase 6)
        Ejecucion ejecucion = ejecucionRepo
                .findFirstByOtIdOrderByNumeroEjecucionDesc(ot.getId()).orElseThrow();
        completarChecklist(ejecucion);

        // completar_trabajo (técnico dueño) — puerta 1: checklist + nota
        transicionar(cookieValue(tecnico), ot.getId(), "t-fin",
                transicionJson("completar_trabajo", "en_ejecucion", null, null))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("pendiente_conformidad"))
                .andExpect(jsonPath("$.ultima_ejecucion.cerrada_en").isNotEmpty());

        // conformidad vía repositorio (endpoint llega en Fase 7)
        conformidad(ejecucion, ConformidadResultado.CONFORME);

        // finalizar (admin) — puerta 2: conformidad registrada
        transicionar(cookieValue(admin), ot.getId(), "t-final",
                transicionJson("finalizar", "pendiente_conformidad", null, null))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("finalizada"));

        // historial completo
        mockMvc.perform(get("/ots/" + ot.getId()).cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.historial.length()").value(5))
                .andExpect(jsonPath("$.historial[0].evento").value("finalizar"))
                .andExpect(jsonPath("$.historial[4].evento").value("asignar"));

        // equipo actualizado
        Equipo equipo = equipoRepo.findById(equipoId).orElseThrow();
        org.assertj.core.api.Assertions.assertThat(equipo.getUltimoMantenimientoAt())
                .isNotNull();
    }

    @Test
    void estadoEsperadoNoCoincide409() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        OrdenTrabajo ot = otEn(OtEstado.PENDIENTE, false);

        transicionar(cookieValue(admin), ot.getId(), "t-conf",
                transicionJson("asignar", "asignada", null, """
                        {"tecnico_id":"%s","ventana_inicio":"2027-02-02T10:00:00Z",
                         "ventana_fin":"2027-02-02T12:00:00Z"}
                        """.formatted(tecnicoId)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("estado_conflicto"))
                .andExpect(jsonPath("$.estado_actual").value("pendiente"));
    }

    @Test
    void eventoNoCorrespondeAlEstado400() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        OrdenTrabajo ot = otEn(OtEstado.PENDIENTE, false);

        transicionar(cookieValue(admin), ot.getId(), "t-inv",
                transicionJson("iniciar_viaje", "pendiente", null, null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("transicion_invalida"));
    }

    @Test
    void cancelarExigeMotivo400() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        OrdenTrabajo ot = otEn(OtEstado.ASIGNADA, true);

        transicionar(cookieValue(admin), ot.getId(), "t-mot",
                transicionJson("cancelar", "asignada", null, null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("transicion_invalida"))
                .andExpect(jsonPath("$.mensaje").value(
                        "el evento cancelar exige motivo"));
    }

    @Test
    void rolEquivocado403() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        Cookie otra = login("andrea.tecnico@fieldflow.demo");
        OrdenTrabajo ot = otEn(OtEstado.ASIGNADA, true);

        // gestión con técnico dueño → 403
        transicionar(cookieValue(tecnico), ot.getId(), "t-r1",
                transicionJson("cancelar", "asignada", "motivo", null))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.codigo").value("prohibido"));

        // campo sin ser dueño → 403
        transicionar(cookieValue(otra), ot.getId(), "t-r2",
                transicionJson("iniciar_viaje", "asignada", null, null))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.codigo").value("prohibido"));

        // campo con admin que no es dueño → 403
        transicionar(cookieValue(admin), ot.getId(), "t-r3",
                transicionJson("iniciar_viaje", "asignada", null, null))
                .andExpect(status().isForbidden());
    }

    @Test
    void idempotenciaReplayNoRepiteEfectos() throws Exception {
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        OrdenTrabajo ot = otEn(OtEstado.ASIGNADA, true);
        String body = transicionJson("iniciar_viaje", "asignada", null, null);

        MvcResult primero = transicionar(cookieValue(tecnico), ot.getId(), "t-idem", body)
                .andExpect(status().isOk())
                .andReturn();
        MvcResult segundo = transicionar(cookieValue(tecnico), ot.getId(), "t-idem", body)
                .andExpect(status().isOk())
                .andReturn();

        String id1 = objectMapper.readTree(primero.getResponse().getContentAsString())
                .get("id").asText();
        String id2 = objectMapper.readTree(segundo.getResponse().getContentAsString())
                .get("id").asText();
        org.assertj.core.api.Assertions.assertThat(id1).isEqualTo(id2);
        org.assertj.core.api.Assertions
                .assertThat(historialRepo.findByOtIdOrderByOcurridoEnDescIdDesc(ot.getId()))
                .hasSize(1);
    }

    @Test
    void idempotenciaReutilizadaConOtraOt409() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        OrdenTrabajo uno = otEn(OtEstado.PENDIENTE, false);
        OrdenTrabajo dos = otEn(OtEstado.PENDIENTE, false);
        String body = transicionJson("cancelar", "pendiente", "motivo", null);

        transicionar(cookieValue(admin), uno.getId(), "t-dup", body)
                .andExpect(status().isOk());

        transicionar(cookieValue(admin), dos.getId(), "t-dup", body)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("idempotencia_conflicto"));
    }

    @Test
    void completarTrabajoSinChecklist400() throws Exception {
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        OrdenTrabajo ot = otEn(OtEstado.EN_EJECUCION, true);
        Ejecucion ejecucion = ejecucionAbierta(ot);
        ejecucion.setNotas("Sin checklist completado");
        ejecucionRepo.save(ejecucion);

        transicionar(cookieValue(tecnico), ot.getId(), "t-chk",
                transicionJson("completar_trabajo", "en_ejecucion", null, null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("evidencia_incompleta"))
                .andExpect(jsonPath("$.mensaje").value("checklist incompleto: 0 de 2 ítems"));
    }

    @Test
    void completarTrabajoSinNota400() throws Exception {
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        OrdenTrabajo ot = otEn(OtEstado.EN_EJECUCION, true);
        Ejecucion ejecucion = ejecucionAbierta(ot);
        checklistRepo.findByEjecucionIdOrderByItemIdAsc(ejecucion.getId()).forEach(r -> {
            r.setCompletado(true);
            checklistRepo.save(r);
        });
        // sin notas ni observaciones

        transicionar(cookieValue(tecnico), ot.getId(), "t-nota",
                transicionJson("completar_trabajo", "en_ejecucion", null, null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("evidencia_incompleta"))
                .andExpect(jsonPath("$.mensaje")
                        .value("se requiere al menos una nota u observación"));
    }

    @Test
    void finalizarSinConformidad400() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        OrdenTrabajo ot = otEn(OtEstado.PENDIENTE_CONFORMIDAD, true);
        Ejecucion ejecucion = ejecucionAbierta(ot);
        ejecucion.setCerradaEn(Instant.now());
        ejecucionRepo.save(ejecucion);
        completarChecklist(ejecucion);

        transicionar(cookieValue(admin), ot.getId(), "t-conf2",
                transicionJson("finalizar", "pendiente_conformidad", null, null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("evidencia_incompleta"))
                .andExpect(jsonPath("$.mensaje").value("se requiere conformidad registrada"));
    }

    @Test
    void rechazoConformidadCreaNuevaEjecucion() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        OrdenTrabajo ot = otEn(OtEstado.PENDIENTE_CONFORMIDAD, true);
        Ejecucion ejecucion = ejecucionAbierta(ot);
        ejecucion.setCerradaEn(Instant.now());
        ejecucionRepo.save(ejecucion);
        completarChecklist(ejecucion);
        conformidad(ejecucion, ConformidadResultado.NO_CONFORME);

        transicionar(cookieValue(admin), ot.getId(), "t-rech",
                transicionJson("rechazo_conformidad", "pendiente_conformidad",
                        "el cliente rechazo", null))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("en_ejecucion"))
                .andExpect(jsonPath("$.ultima_ejecucion.numero_ejecucion").value(2));
    }

    @Test
    void cierreSinFirmaRequiereSinFirma400() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        OrdenTrabajo ot = otEn(OtEstado.PENDIENTE_CONFORMIDAD, true);
        Ejecucion ejecucion = ejecucionAbierta(ot);
        ejecucion.setCerradaEn(Instant.now());
        ejecucionRepo.save(ejecucion);
        completarChecklist(ejecucion);
        conformidad(ejecucion, ConformidadResultado.CONFORME);

        transicionar(cookieValue(admin), ot.getId(), "t-sf",
                transicionJson("cierre_sin_firma", "pendiente_conformidad", "motivo", null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("conformidad_conflicto"));
    }

    @Test
    void reprogramarExigeVentanaYMotivo() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        OrdenTrabajo ot = otEn(OtEstado.ASIGNADA, true);

        transicionar(cookieValue(admin), ot.getId(), "t-rep1",
                transicionJson("reprogramar", "asignada", "motivo", null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("transicion_invalida"));

        transicionar(cookieValue(admin), ot.getId(), "t-rep2",
                transicionJson("reprogramar", "asignada", "motivo", """
                        {"ventana_inicio":"2027-03-01T10:00:00Z",
                         "ventana_fin":"2027-03-01T12:00:00Z"}"""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("reprogramada"))
                .andExpect(jsonPath("$.ventana_inicio").value("2027-03-01T10:00:00Z"))
                .andExpect(jsonPath("$.asignaciones").isEmpty());

        // confirmar_agenda vuelve a asignada
        transicionar(cookieValue(admin), ot.getId(), "t-conf3",
                transicionJson("confirmar_agenda", "reprogramada", null,
                        "{\"tecnico_id\":\"%s\"}".formatted(tecnicoId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("asignada"));
    }

    @Test
    void asignarConAgendaConflicta409() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        OrdenTrabajo una = otEn(OtEstado.ASIGNADA, true);

        OrdenTrabajo otra = otEn(OtEstado.PENDIENTE, false);
        transicionar(cookieValue(admin), otra.getId(), "t-olap", """
                {"evento":"asignar","estado_esperado":"pendiente","payload":{
                 "tecnico_id":"%s",
                 "ventana_inicio":"%s",
                 "ventana_fin":"%s"}}
                """.formatted(tecnicoId, una.getVentanaInicio(), una.getVentanaFin()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("agenda_conflicto"));
    }

    @Test
    void transicionSinIdempotencyKey400() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        OrdenTrabajo ot = otEn(OtEstado.PENDIENTE, false);

        mockMvc.perform(post("/ots/" + ot.getId() + "/transiciones")
                        .cookie(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(transicionJson("cancelar", "pendiente", "x", null)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("solicitud_invalida"));
    }

    @Test
    void otInexistente404() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        transicionar(cookieValue(admin), UUID.randomUUID(), "t-404",
                transicionJson("cancelar", "pendiente", "x", null))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.codigo").value("no_encontrado"));
    }

    @Test
    void quitarUltimoTecnicoExigeMotivo() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        OrdenTrabajo ot = otEn(OtEstado.ASIGNADA, true);

        transicionar(cookieValue(admin), ot.getId(), "t-quit",
                transicionJson("quitar_ultimo_tecnico", "asignada", "sin agenda", null))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("pendiente"))
                .andExpect(jsonPath("$.asignaciones").isEmpty());
    }
}
