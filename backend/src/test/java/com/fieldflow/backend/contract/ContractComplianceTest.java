package com.fieldflow.backend.contract;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fieldflow.backend.auth.LoginRequest;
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
import com.fieldflow.backend.ot.AsignacionRepository;
import com.fieldflow.backend.ot.HistorialRepository;
import com.fieldflow.backend.ot.OrdenTrabajoRepository;
import com.fieldflow.backend.ot.Prioridad;
import com.fieldflow.backend.user.Rol;
import com.fieldflow.backend.user.Usuario;
import com.fieldflow.backend.user.UsuarioRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.networknt.schema.JsonSchema;
import com.networknt.schema.JsonSchemaFactory;
import com.networknt.schema.SchemaLocation;
import jakarta.servlet.http.Cookie;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Base64;
import java.util.UUID;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.ObjectMapper;

/**
 * Valida respuestas del backend contra contract/openapi.yaml (0.2.2).
 * Corresponde al item 10.2 de openspec/changes/archive/2026-12-29-mvp-v1 (tests de contrato).
 */
@SpringBootTest
@AutoConfigureMockMvc
class ContractComplianceTest {

    private static final URI CONTRACT_URI =
            URI.create("https://fieldflow.local/contract/openapi.yaml");
    private static final com.fasterxml.jackson.databind.ObjectMapper JSON2 =
            new com.fasterxml.jackson.databind.ObjectMapper();
    private static JsonSchemaFactory schemaFactory;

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

    @BeforeAll
    static void cargarContrato() throws Exception {
        Path contrato = Path.of("..", "contract", "openapi.yaml");
        assertTrue(Files.exists(contrato),
                "contract/openapi.yaml debe existir en " + contrato.toAbsolutePath());
        String base = CONTRACT_URI.toString();
        schemaFactory = JsonSchemaFactory.getInstance(
                com.networknt.schema.SpecVersion.VersionFlag.V202012,
                b -> b.schemaLoaders(loaders -> loaders.add(iri -> {
                    String actual = iri.toString();
                    if (actual.equals(base) || actual.startsWith(base + "#")) {
                        return () -> Files.newInputStream(contrato);
                    }
                    return null;
                })));
    }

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

        Cliente cliente = new Cliente();
        cliente.setNombre("Hotel Aurora");
        cliente = clienteRepo.save(cliente);
        clienteId = cliente.getId();

        Sede sede = new Sede();
        sede.setCliente(cliente);
        sede.setNombre("Torre Norte");
        sede.setDireccion("Calle 93 #15-20");
        sede.setCiudad("Bogota");
        sede = sedeRepo.save(sede);
        sedeId = sede.getId();

        Equipo equipo = new Equipo();
        equipo.setSede(sede);
        equipo.setNombre("Bomba hidraulica");
        equipo.setCriticidad(Prioridad.MEDIA);
        equipo = equipoRepo.save(equipo);
        equipoId = equipo.getId();

        TipoServicio tipo = new TipoServicio();
        tipo.setCodigo("CORRECTIVO");
        tipo.setNombre("Mantenimiento correctivo");
        tipo = tipoRepo.save(tipo);
        tipoId = tipo.getId();

        ChecklistPlantilla plantilla = new ChecklistPlantilla();
        plantilla.setTipoServicio(tipo);
        plantilla.setItems("[{\"id\":\"i1\",\"etiqueta\":\"Filtro\",\"tipo\":\"booleano\"}]");
        plantilla.setActiva(true);
        plantillaRepo.save(plantilla);
    }

    @Test
    void loginYPerfilCumplenContrato() throws Exception {
        MvcResult login = mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new LoginRequest("admin@fieldflow.demo", "FieldFlow123!"))))
                .andExpect(status().isOk())
                .andReturn();
        validar(login, "LoginResponse");

        Cookie admin = login.getResponse().getCookie("fieldflow_session");
        MvcResult me = mockMvc.perform(get("/auth/me").cookie(admin))
                .andExpect(status().isOk())
                .andReturn();
        validar(me, "Perfil");
    }

    @Test
    void crearListarYDetalleOtsCumplenContrato() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");

        MvcResult crear = mockMvc.perform(post("/ots").cookie(admin)
                        .header("Idempotency-Key", "contract-crear-01")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(crearBody()))
                .andExpect(status().isCreated())
                .andReturn();
        validar(crear, "OTDetalle");
        String otId = JSON2.readTree(crear.getResponse().getContentAsString())
                .get("id").asText();

        MvcResult lista = mockMvc.perform(get("/ots").cookie(admin))
                .andExpect(status().isOk())
                .andReturn();
        validar(lista, "PaginaOTResumen");

        MvcResult detalle = mockMvc.perform(get("/ots/" + otId).cookie(admin))
                .andExpect(status().isOk())
                .andReturn();
        validar(detalle, "OTDetalle");
    }

    @Test
    void meOtsTecnicoCumpleContrato() throws Exception {
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        MvcResult misOts = mockMvc.perform(get("/me/ots").cookie(tecnico))
                .andExpect(status().isOk())
                .andReturn();
        validar(misOts, "PaginaOTResumen");
    }

    @Test
    void ejecucionTrasTransicionesCumpleContrato() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        String otId = crearOt(admin);

        mockMvc.perform(post("/ots/" + otId + "/transiciones").cookie(admin)
                        .header("Idempotency-Key", "contract-asig-01")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"evento":"asignar","estado_esperado":"pendiente",
                                 "payload":{"tecnico_id":"%s",
                                   "ventana_inicio":"2027-02-01T14:00:00Z",
                                   "ventana_fin":"2027-02-01T16:00:00Z"}}
                                """.formatted(tecnicoId)))
                .andExpect(status().isOk());

        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        mockMvc.perform(post("/ots/" + otId + "/transiciones").cookie(tecnico)
                        .header("Idempotency-Key", "contract-viaje-01")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"evento":"iniciar_viaje","estado_esperado":"asignada"}
                                """))
                .andExpect(status().isOk());

        MvcResult trabajo = mockMvc.perform(post("/ots/" + otId + "/transiciones")
                        .cookie(tecnico)
                        .header("Idempotency-Key", "contract-trabajo-01")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"evento":"iniciar_trabajo","estado_esperado":"en_camino"}
                                """))
                .andExpect(status().isOk())
                .andReturn();
        String ejecucionId = JSON2.readTree(trabajo.getResponse().getContentAsString())
                .get("ultima_ejecucion").get("id").asText();

        MvcResult get = mockMvc.perform(get("/ejecuciones/" + ejecucionId)
                        .cookie(tecnico))
                .andExpect(status().isOk())
                .andReturn();
        validar(get, "Ejecucion");
    }

    @Test
    void erroresCumplenSchemaError() throws Exception {
        MvcResult sinSesion = mockMvc.perform(get("/ots"))
                .andExpect(status().isUnauthorized())
                .andReturn();
        validar(sinSesion, "Error");

        Cookie admin = login("admin@fieldflow.demo");
        String otId = crearOt(admin);
        mockMvc.perform(post("/ots/" + otId + "/transiciones").cookie(admin)
                        .header("Idempotency-Key", "contract-conflicto-01")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"evento":"asignar","estado_esperado":"pendiente",
                                 "payload":{"tecnico_id":"%s",
                                   "ventana_inicio":"2027-03-01T14:00:00Z",
                                   "ventana_fin":"2027-03-01T16:00:00Z"}}
                                """.formatted(tecnicoId)))
                .andExpect(status().isOk());

        MvcResult conflicto = mockMvc.perform(post("/ots/" + otId + "/transiciones")
                        .cookie(admin)
                        .header("Idempotency-Key", "contract-conflicto-02")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"evento":"iniciar_viaje","estado_esperado":"pendiente"}
                                """))
                .andExpect(status().isConflict())
                .andReturn();
        validar(conflicto, "Error");
        JsonNode body = JSON2.readTree(conflicto.getResponse().getContentAsString());
        assertTrue(body.hasNonNull("estado_actual"),
                "409 estado_conflicto debe incluir estado_actual");
    }

    @Test
    void flujoCompletoEvidenciaConformidadYCierreCumplenContrato() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        String otId = crearOt(admin);

        mockMvc.perform(post("/ots/" + otId + "/transiciones").cookie(admin)
                        .header("Idempotency-Key", "contract-full-asig")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"evento":"asignar","estado_esperado":"pendiente",
                                 "payload":{"tecnico_id":"%s",
                                   "ventana_inicio":"2027-04-01T14:00:00Z",
                                   "ventana_fin":"2027-04-01T16:00:00Z"}}
                                """.formatted(tecnicoId)))
                .andExpect(status().isOk());

        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        mockMvc.perform(post("/ots/" + otId + "/transiciones").cookie(tecnico)
                        .header("Idempotency-Key", "contract-full-viaje")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"evento":"iniciar_viaje","estado_esperado":"asignada"}
                                """))
                .andExpect(status().isOk());

        MvcResult trabajo = mockMvc.perform(post("/ots/" + otId + "/transiciones")
                        .cookie(tecnico)
                        .header("Idempotency-Key", "contract-full-trabajo")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"evento":"iniciar_trabajo","estado_esperado":"en_camino"}
                                """))
                .andExpect(status().isOk())
                .andReturn();
        String ejecucionId = JSON2.readTree(trabajo.getResponse().getContentAsString())
                .get("ultima_ejecucion").get("id").asText();

        MvcResult patch = mockMvc.perform(patch("/ejecuciones/" + ejecucionId)
                        .cookie(tecnico)
                        .header("Idempotency-Key", "contract-full-patch")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"notas":"Checklist verificado",
                                 "checklist":[{"id":"i1","resultado":"si","completado":true}]}
                                """))
                .andExpect(status().isOk())
                .andReturn();
        validar(patch, "Ejecucion");

        BufferedImage img = new BufferedImage(16, 16, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        ImageIO.write(img, "jpg", baos);
        MockMultipartFile file = new MockMultipartFile(
                "archivo", "evidencia.jpg", "image/jpeg", baos.toByteArray());
        MvcResult evidencia = mockMvc.perform(
                        multipart("/ejecuciones/" + ejecucionId + "/evidencias")
                                .file(file)
                                .cookie(tecnico)
                                .header("Idempotency-Key", "contract-full-ev"))
                .andExpect(status().isCreated())
                .andReturn();
        validar(evidencia, "Evidencia");

        MvcResult completar = mockMvc.perform(post("/ots/" + otId + "/transiciones")
                        .cookie(tecnico)
                        .header("Idempotency-Key", "contract-full-completar")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"evento":"completar_trabajo","estado_esperado":"en_ejecucion"}
                                """))
                .andExpect(status().isOk())
                .andReturn();
        validar(completar, "OTDetalle");

        String firmaB64 = Base64.getEncoder().encodeToString("firma-png".getBytes());
        MvcResult conformidad = mockMvc.perform(
                        post("/ejecuciones/" + ejecucionId + "/conformidad")
                                .cookie(admin)
                                .header("Idempotency-Key", "contract-full-conf")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                        {"firmante_nombre":"Lucia Pardo",
                                         "firmante_cargo":"Operaciones",
                                         "resultado":"conforme",
                                         "firma_base64":"%s"}
                                        """.formatted(firmaB64)))
                .andExpect(status().isCreated())
                .andReturn();
        validar(conformidad, "Conformidad");

        MvcResult finalizar = mockMvc.perform(post("/ots/" + otId + "/transiciones")
                        .cookie(admin)
                        .header("Idempotency-Key", "contract-full-fin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"evento":"finalizar","estado_esperado":"pendiente_conformidad"}
                                """))
                .andExpect(status().isOk())
                .andReturn();
        validar(finalizar, "OTDetalle");

        MvcResult historial = mockMvc.perform(
                        get("/equipos/" + equipoId + "/historial").cookie(admin))
                .andExpect(status().isOk())
                .andReturn();
        validar(historial, "PaginaHistorialEquipo");
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    private void validar(MvcResult result, String schemaName) throws Exception {
        JsonSchema schema = schemaFactory.getSchema(SchemaLocation.of(
                CONTRACT_URI + "#/components/schemas/" + schemaName));
        JsonNode body = JSON2.readTree(result.getResponse().getContentAsString());
        var errores = schema.validate(body);
        assertTrue(errores.isEmpty(),
                () -> "Respuesta viola schema " + schemaName + ": " + errores
                        + "\nbody=" + body);
    }

    private Cookie login(String email) throws Exception {
        MvcResult login = mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new LoginRequest(email, "FieldFlow123!"))))
                .andExpect(status().isOk())
                .andReturn();
        return login.getResponse().getCookie("fieldflow_session");
    }

    private String crearBody() {
        return """
                {"cliente_id":"%s","sede_id":"%s","equipo_id":"%s","tipo_servicio_id":"%s",
                 "prioridad":"media","descripcion":"OT de prueba de contrato",
                 "duracion_min":90,
                 "ventana_inicio":"2027-02-01T14:00:00Z",
                 "ventana_fin":"2027-02-01T16:00:00Z"}
                """.formatted(clienteId, sedeId, equipoId, tipoId);
    }

    private String crearOt(Cookie admin) throws Exception {
        MvcResult crear = mockMvc.perform(post("/ots").cookie(admin)
                        .header("Idempotency-Key",
                                "contract-ot-" + UUID.randomUUID())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(crearBody()))
                .andExpect(status().isCreated())
                .andReturn();
        return JSON2.readTree(crear.getResponse().getContentAsString())
                .get("id").asText();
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
}
