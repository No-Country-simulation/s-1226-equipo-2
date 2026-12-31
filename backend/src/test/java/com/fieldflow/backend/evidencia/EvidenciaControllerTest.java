package com.fieldflow.backend.evidencia;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fieldflow.backend.catalogo.Cliente;
import com.fieldflow.backend.catalogo.ClienteRepository;
import com.fieldflow.backend.catalogo.Equipo;
import com.fieldflow.backend.catalogo.EquipoRepository;
import com.fieldflow.backend.catalogo.Sede;
import com.fieldflow.backend.catalogo.SedeRepository;
import com.fieldflow.backend.catalogo.TipoServicio;
import com.fieldflow.backend.catalogo.TipoServicioRepository;
import com.fieldflow.backend.conformidad.ConformidadClienteRepository;
import com.fieldflow.backend.ejecucion.Ejecucion;
import com.fieldflow.backend.ejecucion.EjecucionRepository;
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
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import javax.imageio.ImageIO;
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

@SpringBootTest
@AutoConfigureMockMvc
class EvidenciaControllerTest {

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
    private com.fieldflow.backend.catalogo.ChecklistPlantillaRepository plantillaRepo;
    @Autowired
    private OrdenTrabajoRepository ordenRepo;
    @Autowired
    private AsignacionRepository asignacionRepo;
    @Autowired
    private HistorialRepository historialRepo;
    @Autowired
    private EjecucionRepository ejecucionRepo;
    @Autowired
    private com.fieldflow.backend.ejecucion.ChecklistRespuestaRepository checklistRepo;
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
    private OrdenTrabajo ot;
    private Ejecucion ejecucion;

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
        equipoRepo.save(equipo);
        TipoServicio tipo = new TipoServicio();
        tipo.setCodigo("MANT");
        tipo.setNombre("Mantenimiento preventivo");
        tipo = tipoRepo.save(tipo);

        ot = new OrdenTrabajo();
        ot.setCodigo("OT-2026-0700");
        ot.setCliente(cliente);
        ot.setSede(sede);
        ot.setEquipo(equipo);
        ot.setTipoServicio(tipo);
        ot.setPrioridad(Prioridad.ALTA);
        ot.setEstado(OtEstado.EN_EJECUCION);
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
        ejecucion.setIniciadaEn(Instant.now().minus(1, ChronoUnit.HOURS));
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

    private byte[] jpegBytes() throws Exception {
        BufferedImage imagen = new BufferedImage(32, 24, BufferedImage.TYPE_INT_RGB);
        imagen.setRGB(0, 0, 0x336699);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(imagen, "jpg", out);
        return out.toByteArray();
    }

    private MockMultipartFile archivo(String nombre, byte[] contenido) {
        return new MockMultipartFile("archivo", nombre, "image/jpeg", contenido);
    }

    @Test
    void subeEvidenciaOk() throws Exception {
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        byte[] bytes = jpegBytes();

        mockMvc.perform(multipart("/ejecuciones/" + ejecucion.getId() + "/evidencias")
                        .file(archivo("foto.jpg", bytes))
                        .param("capturada_en", "2026-12-26T12:00:00Z")
                        .param("sha256", AlmacenEvidencias.sha256(bytes))
                        .cookie(tecnico)
                        .header("Idempotency-Key", "ev-1"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.ejecucion_id").value(ejecucion.getId().toString()))
                .andExpect(jsonPath("$.mime_type").value("image/jpeg"))
                .andExpect(jsonPath("$.ancho").value(32))
                .andExpect(jsonPath("$.alto").value(24))
                .andExpect(jsonPath("$.bytes").value(bytes.length))
                .andExpect(jsonPath("$.capturada_en").value("2026-12-26T12:00:00Z"))
                .andExpect(jsonPath("$.url_firmada").value(
                        org.hamcrest.Matchers.startsWith("/api/v1/evidencias/")));

        // visible en la ejecución
        mockMvc.perform(get("/ejecuciones/" + ejecucion.getId()).cookie(tecnico))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.evidencias.length()").value(1));
    }

    @Test
    void replayMismoContenido() throws Exception {
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        byte[] bytes = jpegBytes();

        MvcResult primero = mockMvc.perform(multipart("/ejecuciones/" + ejecucion.getId() + "/evidencias")
                        .file(archivo("foto.jpg", bytes))
                        .cookie(tecnico)
                        .header("Idempotency-Key", "ev-replay"))
                .andExpect(status().isCreated())
                .andReturn();
        String idOriginal = objectMapper.readTree(primero.getResponse().getContentAsString())
                .get("id").asString();

        mockMvc.perform(multipart("/ejecuciones/" + ejecucion.getId() + "/evidencias")
                        .file(archivo("foto.jpg", bytes))
                        .cookie(tecnico)
                        .header("Idempotency-Key", "ev-replay"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(idOriginal));
    }

    @Test
    void replayOtroContenido409() throws Exception {
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        mockMvc.perform(multipart("/ejecuciones/" + ejecucion.getId() + "/evidencias")
                        .file(archivo("a.jpg", jpegBytes()))
                        .cookie(tecnico)
                        .header("Idempotency-Key", "ev-x"))
                .andExpect(status().isCreated());

        mockMvc.perform(multipart("/ejecuciones/" + ejecucion.getId() + "/evidencias")
                        .file(archivo("b.jpg", new byte[] {1, 2, 3, 4}))
                        .cookie(tecnico)
                        .header("Idempotency-Key", "ev-x"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("idempotencia_conflicto"))
                .andExpect(jsonPath("$.mensaje").value(
                        "Idempotency-Key ya usada con otro contenido"));
    }

    @Test
    void archivoDemasiadoGrande413() throws Exception {
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        byte[] grande = new byte[(int) EvidenciaService.MAX_BYTES + 1];

        mockMvc.perform(multipart("/ejecuciones/" + ejecucion.getId() + "/evidencias")
                        .file(archivo("grande.jpg", grande))
                        .cookie(tecnico)
                        .header("Idempotency-Key", "ev-grande"))
                .andExpect(status().isPayloadTooLarge())
                .andExpect(jsonPath("$.codigo").value("archivo_demasiado_grande"));
    }

    @Test
    void ejecucionCerrada409() throws Exception {
        ejecucion.setCerradaEn(Instant.now());
        ejecucionRepo.save(ejecucion);
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");

        mockMvc.perform(multipart("/ejecuciones/" + ejecucion.getId() + "/evidencias")
                        .file(archivo("foto.jpg", jpegBytes()))
                        .cookie(tecnico)
                        .header("Idempotency-Key", "ev-cerrada"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("ejecucion_cerrada"));
    }

    @Test
    void soloTecnicoDueno403() throws Exception {
        Cookie otra = login("andrea.tecnico@fieldflow.demo");
        mockMvc.perform(multipart("/ejecuciones/" + ejecucion.getId() + "/evidencias")
                        .file(archivo("foto.jpg", jpegBytes()))
                        .cookie(otra)
                        .header("Idempotency-Key", "ev-otra"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.codigo").value("prohibido"));

        Cookie admin = login("admin@fieldflow.demo");
        mockMvc.perform(multipart("/ejecuciones/" + ejecucion.getId() + "/evidencias")
                        .file(archivo("foto.jpg", jpegBytes()))
                        .cookie(admin)
                        .header("Idempotency-Key", "ev-admin"))
                .andExpect(status().isForbidden());
    }

    @Test
    void ejecucionInexistente404() throws Exception {
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        mockMvc.perform(multipart("/ejecuciones/" + UUID.randomUUID() + "/evidencias")
                        .file(archivo("foto.jpg", jpegBytes()))
                        .cookie(tecnico)
                        .header("Idempotency-Key", "ev-404"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.codigo").value("no_encontrado"));
    }

    @Test
    void sinIdempotencyKey400() throws Exception {
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        mockMvc.perform(multipart("/ejecuciones/" + ejecucion.getId() + "/evidencias")
                        .file(archivo("foto.jpg", jpegBytes()))
                        .cookie(tecnico))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("solicitud_invalida"));
    }

    @Test
    void dedupeMismoSha256() throws Exception {
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        byte[] bytes = jpegBytes();

        String id1 = objectId(mockMvc.perform(
                        multipart("/ejecuciones/" + ejecucion.getId() + "/evidencias")
                                .file(archivo("foto.jpg", bytes))
                                .cookie(tecnico)
                                .header("Idempotency-Key", "ev-d1"))
                .andExpect(status().isCreated())
                .andReturn());

        String id2 = objectId(mockMvc.perform(
                        multipart("/ejecuciones/" + ejecucion.getId() + "/evidencias")
                                .file(archivo("foto.jpg", bytes))
                                .cookie(tecnico)
                                .header("Idempotency-Key", "ev-d2"))
                .andExpect(status().isCreated())
                .andReturn());

        org.junit.jupiter.api.Assertions.assertEquals(id1, id2);
    }

    @Test
    void descargarEvidenciaAdminYTecnicoAsignadoOk() throws Exception {
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        byte[] bytes = jpegBytes();

        String evidenciaId = objectId(mockMvc.perform(
                        multipart("/ejecuciones/" + ejecucion.getId() + "/evidencias")
                                .file(archivo("foto.jpg", bytes))
                                .cookie(tecnico)
                                .header("Idempotency-Key", "ev-get-1"))
                .andExpect(status().isCreated())
                .andReturn());

        mockMvc.perform(get("/evidencias/" + evidenciaId).cookie(tecnico))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "image/jpeg"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(content().bytes(bytes));

        Cookie admin = login("admin@fieldflow.demo");
        mockMvc.perform(get("/evidencias/" + evidenciaId).cookie(admin))
                .andExpect(status().isOk())
                .andExpect(content().bytes(bytes));
    }

    @Test
    void descargarEvidenciaOtroTecnico403() throws Exception {
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        String evidenciaId = objectId(mockMvc.perform(
                        multipart("/ejecuciones/" + ejecucion.getId() + "/evidencias")
                                .file(archivo("foto.jpg", jpegBytes()))
                                .cookie(tecnico)
                                .header("Idempotency-Key", "ev-get-403"))
                .andExpect(status().isCreated())
                .andReturn());

        Cookie otra = login("andrea.tecnico@fieldflow.demo");
        mockMvc.perform(get("/evidencias/" + evidenciaId).cookie(otra))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.codigo").value("prohibido"));
    }

    @Test
    void descargarEvidenciaInexistente404() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        mockMvc.perform(get("/evidencias/" + UUID.randomUUID()).cookie(admin))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.codigo").value("no_encontrado"));
    }

    @Test
    void descargarEvidenciaSinSesion401() throws Exception {
        mockMvc.perform(get("/evidencias/" + UUID.randomUUID()))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.codigo").value("no_autorizado"));
    }

    private String objectId(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString())
                .get("id").asString();
    }
}
