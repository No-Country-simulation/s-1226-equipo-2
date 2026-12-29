package com.fieldflow.backend.sync;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fieldflow.backend.catalogo.ChecklistPlantillaRepository;
import com.fieldflow.backend.catalogo.ClienteRepository;
import com.fieldflow.backend.catalogo.EquipoRepository;
import com.fieldflow.backend.catalogo.SedeRepository;
import com.fieldflow.backend.catalogo.TipoServicioRepository;
import com.fieldflow.backend.conformidad.ConformidadClienteRepository;
import com.fieldflow.backend.ejecucion.EjecucionRepository;
import com.fieldflow.backend.evidencia.EvidenciaFotoRepository;
import com.fieldflow.backend.idempotencia.IdempotenciaRepository;
import com.fieldflow.backend.ot.AsignacionRepository;
import com.fieldflow.backend.ot.HistorialRepository;
import com.fieldflow.backend.ot.OrdenTrabajoRepository;
import com.fieldflow.backend.user.Rol;
import com.fieldflow.backend.user.Usuario;
import com.fieldflow.backend.user.UsuarioRepository;
import jakarta.servlet.http.Cookie;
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
class SyncAndHealthTest {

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

    @BeforeEach
    void limpiar() {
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

        Usuario u = new Usuario();
        u.setId(java.util.UUID.randomUUID());
        u.setEmail("admin@fieldflow.demo");
        u.setPasswordHash(passwordEncoder.encode("FieldFlow123!"));
        u.setRol(Rol.ADMIN);
        u.setNombre("Diana Admin");
        u.setActivo(true);
        usuarioRepository.save(u);
    }

    private Cookie login() throws Exception {
        MvcResult login = mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new com.fieldflow.backend.auth.LoginRequest(
                                        "admin@fieldflow.demo", "FieldFlow123!"))))
                .andExpect(status().isOk())
                .andReturn();
        return login.getResponse().getCookie("fieldflow_session");
    }

    @Test
    void healthPublico() throws Exception {
        mockMvc.perform(get("/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"));
    }

    @Test
    void syncCambiosSinSesion401() throws Exception {
        mockMvc.perform(get("/sync/cambios").param("since", "2026-12-01T00:00:00Z"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.codigo").value("no_autorizado"));
    }

    @Test
    void syncCambiosStub501() throws Exception {
        Cookie admin = login();
        mockMvc.perform(get("/sync/cambios")
                        .param("since", "2026-12-01T00:00:00Z")
                        .cookie(admin))
                .andExpect(status().isNotImplemented())
                .andExpect(jsonPath("$.codigo").value("no_implementado"));
    }

    @Test
    void syncCambiosSinceInvalido400() throws Exception {
        Cookie admin = login();
        mockMvc.perform(get("/sync/cambios")
                        .param("since", "ayer")
                        .cookie(admin))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("solicitud_invalida"));
    }

    @Test
    void syncCambiosSinceObligatorio400() throws Exception {
        Cookie admin = login();
        mockMvc.perform(get("/sync/cambios").cookie(admin))
                .andExpect(status().isBadRequest());
    }

    @Test
    void syncReintentarStub404() throws Exception {
        Cookie admin = login();
        mockMvc.perform(post("/sync/cambios/camb-1/reintentar").cookie(admin))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.codigo").value("no_encontrado"));
    }
}
