package com.fieldflow.backend.conformidad;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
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
import com.fieldflow.backend.ejecucion.Ejecucion;
import com.fieldflow.backend.ejecucion.EjecucionRepository;
import com.fieldflow.backend.evidencia.EvidenciaFotoRepository;
import com.fieldflow.backend.idempotencia.IdempotenciaRepository;
import com.fieldflow.backend.ot.AsignacionOt;
import com.fieldflow.backend.ot.AsignacionRepository;
import com.fieldflow.backend.ot.HistorialRepository;
import com.fieldflow.backend.ot.OtEstado;
import com.fieldflow.backend.ot.OrdenTrabajo;
import com.fieldflow.backend.ot.OrdenTrabajoRepository;
import com.fieldflow.backend.ot.Prioridad;
import com.fieldflow.backend.user.Rol;
import com.fieldflow.backend.user.Usuario;
import com.fieldflow.backend.user.UsuarioRepository;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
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
class ConformidadControllerTest {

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
    private EvidenciaFotoRepository evidenciaRepo;
    @Autowired
    private ConformidadClienteRepository conformidadRepo;
    @Autowired
    private IdempotenciaRepository idemRepo;
    @Autowired
    private PasswordEncoder passwordEncoder;

    private UUID tecnicoId;
    private OrdenTrabajo ot;
    private Ejecucion ejecucion;

    private static final String FIRMA_B64 =
            Base64.getEncoder().encodeToString("firma-demo".getBytes());

    @BeforeEach
    void seed() {
        conformidadRepo.deleteAll();
        evidenciaRepo.deleteAll();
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
        usuario("andrea.tecnico@fieldflow.demo", Rol.TECNICO, "Andrea Rios");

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
        equipoRepo.save(equipo);
        TipoServicio tipo = new TipoServicio();
        tipo.setCodigo("MANT");
        tipo.setNombre("Mantenimiento preventivo");
        tipo = tipoRepo.save(tipo);
        ChecklistPlantilla plantilla = new ChecklistPlantilla();
        plantilla.setTipoServicio(tipo);
        plantilla.setItems("{\"id\":\"i1\",\"etiqueta\":\"Filtro\",\"tipo\":\"booleano\"}");
        plantilla.setActiva(true);
        plantillaRepo.save(plantilla);

        ot = new OrdenTrabajo();
        ot.setCodigo("OT-2026-0600");
        ot.setCliente(cliente);
        ot.setSede(sede);
        ot.setEquipo(equipo);
        ot.setTipoServicio(tipo);
        ot.setPrioridad(Prioridad.ALTA);
        ot.setEstado(OtEstado.PENDIENTE_CONFORMIDAD);
        ot.setVentanaInicio(Instant.now().plus(1, ChronoUnit.DAYS));
        ot.setVentanaFin(Instant.now().plus(1, ChronoUnit.DAYS).plus(2, ChronoUnit.HOURS));
        ot = ordenRepo.save(ot);

        AsignacionOt asignacion = new AsignacionOt();
        asignacion.setOt(ot);
        asignacion.setTecnico(usuarioRepository.findById(tecnicoId).orElseThrow());
        asignacion.setEsDueno(true);
        asignacion.setVentanaInicio(ot.getVentanaInicio());
        asignacion.setVentanaFin(ot.getVentanaFin());
        asignacion.setActiva(true);
        asignacionRepo.save(asignacion);

        ejecucion = new Ejecucion();
        ejecucion.setOt(ot);
        ejecucion.setTecnico(usuarioRepository.findById(tecnicoId).orElseThrow());
        ejecucion.setNumeroEjecucion(1);
        ejecucion.setIniciadaEn(Instant.now().minus(2, ChronoUnit.HOURS));
        ejecucion.setCerradaEn(Instant.now().minus(1, ChronoUnit.HOURS));
        ejecucion = ejecucionRepo.save(ejecucion);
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

    private String body(String resultado, String comentario, String firma) {
        return """
                {
                  "firmante_nombre": "Laura Gomez",
                  "firmante_cargo": "Gerente de sede",
                  "resultado": "%s",
                  "comentario": %s,
                  "firma_base64": %s
                }
                """.formatted(
                resultado,
                comentario == null ? "null" : "\"" + comentario + "\"",
                firma == null ? "null" : "\"" + firma + "\"");
    }

    @Test
    void registrarConformeOk() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        mockMvc.perform(post("/ejecuciones/" + ejecucion.getId() + "/conformidad")
                        .cookie(admin)
                        .header("Idempotency-Key", "c-1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("conforme", null, FIRMA_B64)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.resultado").value("conforme"))
                .andExpect(jsonPath("$.firmante_nombre").value("Laura Gomez"))
                .andExpect(jsonPath("$.firmante_cargo").value("Gerente de sede"))
                .andExpect(jsonPath("$.firma_url").value(
                        org.hamcrest.Matchers.allOf(
                                org.hamcrest.Matchers.startsWith("/api/v1/conformidades/"),
                                org.hamcrest.Matchers.endsWith("/firma"))));

        // persistido
        mockMvc.perform(get("/ejecuciones/" + ejecucion.getId()).cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.conformidad.resultado").value("conforme"));
    }

    @Test
    void registrarSinFirmaRequiereComentario() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        mockMvc.perform(post("/ejecuciones/" + ejecucion.getId() + "/conformidad")
                        .cookie(admin)
                        .header("Idempotency-Key", "c-sin-firma")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("sin_firma", null, null)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("solicitud_invalida"))
                .andExpect(jsonPath("$.mensaje").value(
                        "comentario es obligatorio para resultado sin_firma"));
    }

    @Test
    void registrarConformeSinFirmaBase64() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        mockMvc.perform(post("/ejecuciones/" + ejecucion.getId() + "/conformidad")
                        .cookie(admin)
                        .header("Idempotency-Key", "c-sin-b64")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("conforme", null, null)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("solicitud_invalida"))
                .andExpect(jsonPath("$.mensaje").value(
                        "firma_base64 es obligatorio para resultado conforme"));
    }

    @Test
    void yaExisteConformidad409() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        mockMvc.perform(post("/ejecuciones/" + ejecucion.getId() + "/conformidad")
                        .cookie(admin)
                        .header("Idempotency-Key", "c-1a")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("conforme", null, FIRMA_B64)))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/ejecuciones/" + ejecucion.getId() + "/conformidad")
                        .cookie(admin)
                        .header("Idempotency-Key", "c-1b")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("conforme", null, FIRMA_B64)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("conformidad_conflicto"))
                .andExpect(jsonPath("$.mensaje").value(
                        "ya existe conformidad para esta ejecución"));
    }

    @Test
    void otNoEnPendienteConformidad409() throws Exception {
        ot.setEstado(OtEstado.EN_EJECUCION);
        ordenRepo.save(ot);
        Cookie admin = login("admin@fieldflow.demo");

        mockMvc.perform(post("/ejecuciones/" + ejecucion.getId() + "/conformidad")
                        .cookie(admin)
                        .header("Idempotency-Key", "c-estado")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("conforme", null, FIRMA_B64)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("conformidad_conflicto"))
                .andExpect(jsonPath("$.mensaje").value(
                        "la OT no está en pendiente_conformidad"))
                .andExpect(jsonPath("$.estado_actual").value("en_ejecucion"));
    }

    @Test
    void soloAdmin403() throws Exception {
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        mockMvc.perform(post("/ejecuciones/" + ejecucion.getId() + "/conformidad")
                        .cookie(tecnico)
                        .header("Idempotency-Key", "c-tecnico")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("conforme", null, FIRMA_B64)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.codigo").value("prohibido"));
    }

    @Test
    void ejecucionInexistente404() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        mockMvc.perform(post("/ejecuciones/" + UUID.randomUUID() + "/conformidad")
                        .cookie(admin)
                        .header("Idempotency-Key", "c-404")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("conforme", null, FIRMA_B64)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.codigo").value("no_encontrado"));
    }

    @Test
    void sinIdempotencyKey400() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        mockMvc.perform(post("/ejecuciones/" + ejecucion.getId() + "/conformidad")
                        .cookie(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("conforme", null, FIRMA_B64)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("solicitud_invalida"));
    }

    @Test
    void idempotenciaReplay() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        mockMvc.perform(post("/ejecuciones/" + ejecucion.getId() + "/conformidad")
                        .cookie(admin)
                        .header("Idempotency-Key", "c-replay")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("conforme", null, FIRMA_B64)))
                .andExpect(status().isCreated());

        // Segunda llamada con la misma clave: replay sin re-ejecutar (no debe 409)
        mockMvc.perform(post("/ejecuciones/" + ejecucion.getId() + "/conformidad")
                        .cookie(admin)
                        .header("Idempotency-Key", "c-replay")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("no_conforme", "otro", null)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.resultado").value("conforme"));
    }

    @Test
    void descargarFirmaAdminYTecnicoOkY403OtroTecnico() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        MvcResult res = mockMvc.perform(post("/ejecuciones/" + ejecucion.getId() + "/conformidad")
                        .cookie(admin)
                        .header("Idempotency-Key", "c-firma-get")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("conforme", null, FIRMA_B64)))
                .andExpect(status().isCreated())
                .andReturn();
        String conformidadId = objectMapper.readTree(res.getResponse().getContentAsString())
                .get("id").asText();

        mockMvc.perform(get("/conformidades/" + conformidadId + "/firma").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "image/png"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(content().bytes("firma-demo".getBytes()));

        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        mockMvc.perform(get("/conformidades/" + conformidadId + "/firma").cookie(tecnico))
                .andExpect(status().isOk())
                .andExpect(content().bytes("firma-demo".getBytes()));

        Cookie otra = login("andrea.tecnico@fieldflow.demo");
        mockMvc.perform(get("/conformidades/" + conformidadId + "/firma").cookie(otra))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.codigo").value("prohibido"));
    }

    @Test
    void descargarFirmaSinFirma404() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        MvcResult res = mockMvc.perform(post("/ejecuciones/" + ejecucion.getId() + "/conformidad")
                        .cookie(admin)
                        .header("Idempotency-Key", "c-sin-firma-get")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("sin_firma", "Cliente ausente", null)))
                .andExpect(status().isCreated())
                .andReturn();
        String conformidadId = objectMapper.readTree(res.getResponse().getContentAsString())
                .get("id").asText();

        mockMvc.perform(get("/conformidades/" + conformidadId + "/firma").cookie(admin))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.codigo").value("no_encontrado"));
    }

    @Test
    void idempotenciaReutilizadaOtraEjecucion409() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        mockMvc.perform(post("/ejecuciones/" + ejecucion.getId() + "/conformidad")
                        .cookie(admin)
                        .header("Idempotency-Key", "c-conflicto-ej")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("conforme", null, FIRMA_B64)))
                .andExpect(status().isCreated());

        Ejecucion segunda = new Ejecucion();
        segunda.setOt(ot);
        segunda.setTecnico(usuarioRepository.findById(tecnicoId).orElseThrow());
        segunda.setNumeroEjecucion(2);
        segunda.setIniciadaEn(Instant.now().minus(30, ChronoUnit.MINUTES));
        segunda.setCerradaEn(Instant.now());
        segunda = ejecucionRepo.save(segunda);

        mockMvc.perform(post("/ejecuciones/" + segunda.getId() + "/conformidad")
                        .cookie(admin)
                        .header("Idempotency-Key", "c-conflicto-ej")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("conforme", null, FIRMA_B64)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("idempotencia_conflicto"));
    }
}
