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
import com.fieldflow.backend.conformidad.ConformidadClienteRepository;
import com.fieldflow.backend.ejecucion.ChecklistRespuestaRepository;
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
class OtControllerTest {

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

    private UUID clienteId;
    private UUID sedeId;
    private UUID equipoId;
    private UUID tipoId;
    private UUID tecnicoId;
    private UUID adminId;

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

        adminId = usuario("admin@fieldflow.demo", Rol.ADMIN, "Diana Admin");
        tecnicoId = usuario("carlos.tecnico@fieldflow.demo", Rol.TECNICO, "Carlos Mendez");
        usuario("andrea.tecnico@fieldflow.demo", Rol.TECNICO, "Andrea Rios");

        Cliente cliente = new Cliente();
        cliente.setNombre("ACME Retail");
        cliente = clienteRepo.save(cliente);
        clienteId = cliente.getId();

        Sede sede = new Sede();
        sede.setCliente(cliente);
        sede.setNombre("Sede Centro");
        sede.setDireccion("Calle 10 # 40-20");
        sede.setCiudad("Bogota");
        sede = sedeRepo.save(sede);
        sedeId = sede.getId();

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
        tipoId = tipo.getId();

        ChecklistPlantilla plantilla = new ChecklistPlantilla();
        plantilla.setTipoServicio(tipo);
        plantilla.setItems("[{\"id\":\"i1\",\"etiqueta\":\"Filtro limpio\",\"tipo\":\"booleano\"}]");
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

    private String body() {
        Instant inicio = Instant.now().plus(2, ChronoUnit.DAYS).truncatedTo(ChronoUnit.MINUTES);
        Instant fin = inicio.plus(2, ChronoUnit.HOURS);
        return """
                {
                  "cliente_id": "%s",
                  "sede_id": "%s",
                  "equipo_id": "%s",
                  "tipo_servicio_id": "%s",
                  "prioridad": "alta",
                  "descripcion": "Revision de aire acondicionado",
                  "duracion_min": 60,
                  "ventana_inicio": "%s",
                  "ventana_fin": "%s"
                }
                """.formatted(clienteId, sedeId, equipoId, tipoId, inicio, fin);
    }

    private String bodyConTecnico() {
        // Ventana fija: evita que dos llamadas caigan en minutos distintos.
        return """
                {
                  "cliente_id": "%s",
                  "sede_id": "%s",
                  "equipo_id": "%s",
                  "tipo_servicio_id": "%s",
                  "prioridad": "media",
                  "ventana_inicio": "2027-01-15T10:00:00Z",
                  "ventana_fin": "2027-01-15T12:00:00Z",
                  "tecnico_id": "%s"
                }
                """.formatted(clienteId, sedeId, equipoId, tipoId, tecnicoId);
    }

    @Test
    void listarOtsAdminOk() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        mockMvc.perform(post("/ots")
                        .cookie(admin)
                        .header("Idempotency-Key", "k1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.codigo").value("OT-"
                        + java.time.Year.now().getValue() + "-0001"))
                .andExpect(jsonPath("$.estado").value("pendiente"))
                .andExpect(jsonPath("$.cliente.nombre").value("ACME Retail"))
                .andExpect(jsonPath("$.sede.ciudad").value("Bogota"))
                .andExpect(jsonPath("$.tipo_servicio.codigo").value("MANT"))
                .andExpect(jsonPath("$.sincronizado").value(true))
                .andExpect(jsonPath("$.sync_estado").value("sincronizado"))
                .andExpect(jsonPath("$.historial[0].evento").value("crear"))
                .andExpect(jsonPath("$.plantilla_checklist[0].id").value("i1"));

        mockMvc.perform(get("/ots").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.page").value(1))
                .andExpect(jsonPath("$.page_size").value(20));
    }

    @Test
    void listarOtsTecnicoProhibido() throws Exception {
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        mockMvc.perform(get("/ots").cookie(tecnico))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.codigo").value("prohibido"));
    }

    @Test
    void listarMisOtsSoloAsignadas() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        mockMvc.perform(post("/ots")
                        .cookie(admin)
                        .header("Idempotency-Key", "k-asig")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bodyConTecnico()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.asignaciones[0].es_dueno").value(true))
                .andExpect(jsonPath("$.asignaciones[0].tecnico.nombre").value("Carlos Mendez"));

        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        mockMvc.perform(get("/me/ots").cookie(tecnico))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[0].codigo").isNotEmpty());

        Cookie andrea = login("andrea.tecnico@fieldflow.demo");
        mockMvc.perform(get("/me/ots").cookie(andrea))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(0));
    }

    @Test
    void crearSinIdempotencyKey400() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        mockMvc.perform(post("/ots")
                        .cookie(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("solicitud_invalida"));
    }

    @Test
    void crearIdempotenciaReplayMismoBody() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        MvcResult primero = mockMvc.perform(post("/ots")
                        .cookie(admin)
                        .header("Idempotency-Key", "replay-1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body()))
                .andExpect(status().isCreated())
                .andReturn();

        MvcResult segundo = mockMvc.perform(post("/ots")
                        .cookie(admin)
                        .header("Idempotency-Key", "replay-1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body()))
                .andExpect(status().isCreated())
                .andReturn();

        String id1 = objectMapper.readTree(primero.getResponse().getContentAsString()).get("id").asText();
        String id2 = objectMapper.readTree(segundo.getResponse().getContentAsString()).get("id").asText();
        org.assertj.core.api.Assertions.assertThat(id1).isEqualTo(id2);
        org.assertj.core.api.Assertions.assertThat(ordenRepo.count()).isEqualTo(1);
    }

    @Test
    void crearAgendaConflicto409() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        mockMvc.perform(post("/ots")
                        .cookie(admin)
                        .header("Idempotency-Key", "k-a1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bodyConTecnico()))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/ots")
                        .cookie(admin)
                        .header("Idempotency-Key", "k-a2")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bodyConTecnico()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("agenda_conflicto"));
    }

    @Test
    void crearVentanaIncoherente400() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        Instant fin = Instant.now().plus(1, ChronoUnit.DAYS);
        String json = """
                {
                  "cliente_id": "%s",
                  "sede_id": "%s",
                  "equipo_id": "%s",
                  "tipo_servicio_id": "%s",
                  "prioridad": "alta",
                  "ventana_inicio": "%s",
                  "ventana_fin": "%s"
                }
                """.formatted(clienteId, sedeId, equipoId, tipoId, fin.plus(3600, ChronoUnit.SECONDS), fin);
        mockMvc.perform(post("/ots")
                        .cookie(admin)
                        .header("Idempotency-Key", "k-v1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("solicitud_invalida"));
    }

    @Test
    void crearSedeAjenaAlCliente400() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");

        Cliente otroCliente = new Cliente();
        otroCliente.setNombre("Beta Foods");
        otroCliente = clienteRepo.save(otroCliente);

        Sede sedeAjena = new Sede();
        sedeAjena.setCliente(otroCliente);
        sedeAjena.setNombre("Sede Ajena");
        sedeAjena.setDireccion("Cra 7 # 1-1");
        sedeAjena.setCiudad("Medellin");
        sedeAjena = sedeRepo.save(sedeAjena);

        String json = """
                {
                  "cliente_id": "%s",
                  "sede_id": "%s",
                  "equipo_id": "%s",
                  "tipo_servicio_id": "%s",
                  "prioridad": "alta",
                  "ventana_inicio": "%s",
                  "ventana_fin": "%s"
                }
                """.formatted(clienteId, sedeAjena.getId(), equipoId, tipoId,
                        Instant.now().plus(5, ChronoUnit.DAYS),
                        Instant.now().plus(5, ChronoUnit.DAYS).plus(3600, ChronoUnit.SECONDS));
        mockMvc.perform(post("/ots")
                        .cookie(admin)
                        .header("Idempotency-Key", "k-s1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("solicitud_invalida"));
    }

    @Test
    void obtenerDetallePermisos() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        MvcResult creado = mockMvc.perform(post("/ots")
                        .cookie(admin)
                        .header("Idempotency-Key", "k-det")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bodyConTecnico()))
                .andExpect(status().isCreated())
                .andReturn();
        UUID otId = UUID.fromString(objectMapper
                .readTree(creado.getResponse().getContentAsString()).get("id").asText());

        mockMvc.perform(get("/ots/" + otId).cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(otId.toString()))
                .andExpect(jsonPath("$.ultima_ejecucion").value(org.hamcrest.Matchers.nullValue()))
                .andExpect(jsonPath("$.estado_actualizado_en").exists());

        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        mockMvc.perform(get("/ots/" + otId).cookie(tecnico))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.codigo").isNotEmpty());

        Cookie andrea = login("andrea.tecnico@fieldflow.demo");
        mockMvc.perform(get("/ots/" + otId).cookie(andrea))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/ots/" + UUID.randomUUID()).cookie(admin))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.codigo").value("no_encontrado"));
    }

    @Test
    void listarConFiltroEstado() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        mockMvc.perform(post("/ots")
                        .cookie(admin)
                        .header("Idempotency-Key", "k-f1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body()))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/ots").cookie(admin).param("estado", "pendiente"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1));

        mockMvc.perform(get("/ots").cookie(admin).param("estado", "finalizada"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(0));
    }

    @Test
    void paginacionInvalida400() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        mockMvc.perform(get("/ots").cookie(admin).param("page_size", "500"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("solicitud_invalida"));
    }
}
