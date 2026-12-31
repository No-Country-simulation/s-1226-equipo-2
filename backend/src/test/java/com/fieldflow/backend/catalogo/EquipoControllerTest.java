package com.fieldflow.backend.catalogo;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fieldflow.backend.auth.LoginRequest;
import com.fieldflow.backend.conformidad.ConformidadClienteRepository;
import com.fieldflow.backend.ejecucion.ChecklistRespuestaRepository;
import com.fieldflow.backend.ejecucion.EjecucionRepository;
import com.fieldflow.backend.evidencia.EvidenciaFotoRepository;
import com.fieldflow.backend.idempotencia.IdempotenciaRepository;
import com.fieldflow.backend.ot.AsignacionRepository;
import com.fieldflow.backend.ot.HistorialEstadoOt;
import com.fieldflow.backend.ot.HistorialRepository;
import com.fieldflow.backend.ot.OrdenTrabajo;
import com.fieldflow.backend.ot.OrdenTrabajoRepository;
import com.fieldflow.backend.ot.OtEstado;
import com.fieldflow.backend.ot.Prioridad;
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
class EquipoControllerTest {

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

    private UUID adminId;
    private UUID tecnicoId;
    private UUID equipoConHistorialId;
    private UUID equipoSinHistorialId;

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

        Cliente cliente = new Cliente();
        cliente.setNombre("Hotel Aurora");
        cliente = clienteRepo.save(cliente);

        Sede sede = new Sede();
        sede.setCliente(cliente);
        sede.setNombre("Torre Norte");
        sede.setDireccion("Calle 93 #15-20");
        sede.setCiudad("Bogota");
        sede = sedeRepo.save(sede);

        Equipo equipo1 = new Equipo();
        equipo1.setSede(sede);
        equipo1.setNombre("Ascensor principal");
        equipo1.setCriticidad(Prioridad.ALTA);
        equipoConHistorialId = equipoRepo.save(equipo1).getId();

        Equipo equipo2 = new Equipo();
        equipo2.setSede(sede);
        equipo2.setNombre("Caldera auxiliar");
        equipo2.setCriticidad(Prioridad.MEDIA);
        equipoSinHistorialId = equipoRepo.save(equipo2).getId();

        TipoServicio tipo = new TipoServicio();
        tipo.setCodigo("CORRECTIVO");
        tipo.setNombre("Mantenimiento correctivo");
        tipo = tipoRepo.save(tipo);

        OrdenTrabajo ot = new OrdenTrabajo();
        ot.setCodigo("OT-2026-0001");
        ot.setCliente(cliente);
        ot.setSede(sede);
        ot.setEquipo(equipo1);
        ot.setTipoServicio(tipo);
        ot.setPrioridad(Prioridad.ALTA);
        ot.setEstado(OtEstado.FINALIZADA);
        ot.setVentanaInicio(Instant.now().minus(2, ChronoUnit.DAYS));
        ot.setVentanaFin(Instant.now().minus(2, ChronoUnit.DAYS).plus(2, ChronoUnit.HOURS));
        ot = ordenRepo.save(ot);

        Usuario admin = usuarioRepository.findById(adminId).orElseThrow();
        Usuario tecnico = usuarioRepository.findById(tecnicoId).orElseThrow();

        HistorialEstadoOt h1 = new HistorialEstadoOt();
        h1.setOt(ot);
        h1.setEstadoAnterior(null);
        h1.setEstadoNuevo(OtEstado.PENDIENTE);
        h1.setEvento("crear");
        h1.setActor(admin);
        h1.setOcurridoEn(Instant.parse("2026-12-08T10:00:00Z"));
        historialRepo.save(h1);

        HistorialEstadoOt h2 = new HistorialEstadoOt();
        h2.setOt(ot);
        h2.setEstadoAnterior(OtEstado.PENDIENTE_CONFORMIDAD);
        h2.setEstadoNuevo(OtEstado.FINALIZADA);
        h2.setEvento("finalizar");
        h2.setMotivo("Mantenimiento completado");
        h2.setActor(tecnico);
        h2.setOcurridoEn(Instant.parse("2026-12-09T15:00:00Z"));
        historialRepo.save(h2);
    }

    @Test
    void historialPaginadoYOrdenDescendenteOk() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        mockMvc.perform(get("/equipos/" + equipoConHistorialId + "/historial")
                        .cookie(admin)
                        .param("page", "1")
                        .param("page_size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.page").value(1))
                .andExpect(jsonPath("$.page_size").value(1))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].codigo").value("OT-2026-0001"))
                .andExpect(jsonPath("$.items[0].estado").value("finalizada"))
                .andExpect(jsonPath("$.items[0].fecha").value("2026-12-09T15:00:00Z"))
                .andExpect(jsonPath("$.items[0].resumen").value("Mantenimiento completado"))
                .andExpect(jsonPath("$.items[0].tecnico.nombre").value("Carlos Mendez"));

        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        mockMvc.perform(get("/equipos/" + equipoConHistorialId + "/historial")
                        .cookie(tecnico)
                        .param("page", "2")
                        .param("page_size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.items[0].estado").value("pendiente"))
                .andExpect(jsonPath("$.items[0].fecha").value("2026-12-08T10:00:00Z"))
                .andExpect(jsonPath("$.items[0].resumen").value("Evento crear"))
                .andExpect(jsonPath("$.items[0].tecnico.nombre").value("Diana Admin"));
    }

    @Test
    void historialEquipoSinIntervenciones200Vacio() throws Exception {
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        mockMvc.perform(get("/equipos/" + equipoSinHistorialId + "/historial").cookie(tecnico))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(0))
                .andExpect(jsonPath("$.items").isArray())
                .andExpect(jsonPath("$.items.length()").value(0));
    }

    @Test
    void historialEquipoInexistente404() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        mockMvc.perform(get("/equipos/" + UUID.randomUUID() + "/historial").cookie(admin))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.codigo").value("no_encontrado"));
    }

    @Test
    void historialPaginacionInvalida400() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        mockMvc.perform(get("/equipos/" + equipoConHistorialId + "/historial")
                        .cookie(admin)
                        .param("page", "0"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("solicitud_invalida"));

        mockMvc.perform(get("/equipos/" + equipoConHistorialId + "/historial")
                        .cookie(admin)
                        .param("page_size", "101"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("solicitud_invalida"));
    }

    @Test
    void historialSinSesion401() throws Exception {
        mockMvc.perform(get("/equipos/" + equipoConHistorialId + "/historial"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.codigo").value("no_autorizado"));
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
                                new LoginRequest(email, "FieldFlow123!"))))
                .andExpect(status().isOk())
                .andReturn();
        return login.getResponse().getCookie("fieldflow_session");
    }
}
