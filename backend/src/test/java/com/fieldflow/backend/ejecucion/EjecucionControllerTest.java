package com.fieldflow.backend.ejecucion;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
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
class EjecucionControllerTest {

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
        ChecklistPlantilla plantilla = new ChecklistPlantilla();
        plantilla.setTipoServicio(tipo);
        plantilla.setItems("[{\"id\":\"i1\",\"etiqueta\":\"Filtro\",\"tipo\":\"booleano\"},"
                + "{\"id\":\"i2\",\"etiqueta\":\"Presion\",\"tipo\":\"numero\"}]");
        plantilla.setActiva(true);
        plantillaRepo.save(plantilla);

        ot = new OrdenTrabajo();
        ot.setCodigo("OT-2026-0500");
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
        ejecucion.setIniciadaEn(Instant.now());
        ejecucion = ejecucionRepo.save(ejecucion);
        for (String[] item : new String[][] {{"i1", "booleano"}, {"i2", "numero"}}) {
            ChecklistRespuesta r = new ChecklistRespuesta();
            r.setEjecucion(ejecucion);
            r.setItemId(item[0]);
            r.setEtiqueta(item[1]);
            r.setTipo(TipoChecklistItem.from(item[1]));
            r.setCompletado(false);
            checklistRepo.save(r);
        }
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

    @Test
    void getEjecucionAdminYAsignado() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        mockMvc.perform(get("/ejecuciones/" + ejecucion.getId()).cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(ejecucion.getId().toString()))
                .andExpect(jsonPath("$.ot_id").value(ot.getId().toString()))
                .andExpect(jsonPath("$.numero_ejecucion").value(1))
                .andExpect(jsonPath("$.checklist.length()").value(2))
                .andExpect(jsonPath("$.checklist[0].completado").value(false))
                .andExpect(jsonPath("$.mediciones").isArray())
                .andExpect(jsonPath("$.evidencias").isArray())
                .andExpect(jsonPath("$.conformidad").value(org.hamcrest.Matchers.nullValue()));

        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        mockMvc.perform(get("/ejecuciones/" + ejecucion.getId()).cookie(tecnico))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").exists());
    }

    @Test
    void getEjecucionSinAcceso403() throws Exception {
        Cookie otra = login("andrea.tecnico@fieldflow.demo");
        mockMvc.perform(get("/ejecuciones/" + ejecucion.getId()).cookie(otra))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.codigo").value("prohibido"));
    }

    @Test
    void getEjecucionInexistente404() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        mockMvc.perform(get("/ejecuciones/" + UUID.randomUUID()).cookie(admin))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.codigo").value("no_encontrado"));
    }

    @Test
    void patchAutosaveOk() throws Exception {
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        String body = """
                {
                  "notas": "Cambio de filtro realizado",
                  "observaciones": "Cliente presente",
                  "checklist": [
                    {"id":"i1","resultado":"OK","completado":true},
                    {"id":"i2","valor":10.5,"resultado":"10.5","completado":true}
                  ],
                  "mediciones": [
                    {"nombre":"presion","valor":"10.5","unidad":"psi"}
                  ]
                }
                """;
        mockMvc.perform(patch("/ejecuciones/" + ejecucion.getId())
                        .cookie(tecnico)
                        .header("Idempotency-Key", "e-1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.notas").value("Cambio de filtro realizado"))
                .andExpect(jsonPath("$.observaciones").value("Cliente presente"))
                .andExpect(jsonPath("$.checklist[0].completado").value(true))
                .andExpect(jsonPath("$.checklist[1].valor").value(10.5))
                .andExpect(jsonPath("$.mediciones[0].nombre").value("presion"))
                .andExpect(jsonPath("$.mediciones[0].valor").value("10.5"));

        // persistido
        mockMvc.perform(get("/ejecuciones/" + ejecucion.getId()).cookie(tecnico))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.notas").value("Cambio de filtro realizado"))
                .andExpect(jsonPath("$.checklist[0].completado").value(true));
    }

    @Test
    void patchEjecucionCerrada409() throws Exception {
        ejecucion.setCerradaEn(Instant.now());
        ejecucionRepo.save(ejecucion);
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");

        mockMvc.perform(patch("/ejecuciones/" + ejecucion.getId())
                        .cookie(tecnico)
                        .header("Idempotency-Key", "e-cerrada")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"notas\":\"x\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("ejecucion_cerrada"))
                .andExpect(jsonPath("$.mensaje").value("la ejecución ya está cerrada"));
    }

    @Test
    void patchSoloTecnicoDueno() throws Exception {
        Cookie admin = login("admin@fieldflow.demo");
        mockMvc.perform(patch("/ejecuciones/" + ejecucion.getId())
                        .cookie(admin)
                        .header("Idempotency-Key", "e-admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"notas\":\"x\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.codigo").value("prohibido"));

        Cookie otra = login("andrea.tecnico@fieldflow.demo");
        mockMvc.perform(patch("/ejecuciones/" + ejecucion.getId())
                        .cookie(otra)
                        .header("Idempotency-Key", "e-otra")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"notas\":\"x\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void patchSinIdempotencyKey400() throws Exception {
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        mockMvc.perform(patch("/ejecuciones/" + ejecucion.getId())
                        .cookie(tecnico)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"notas\":\"x\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("solicitud_invalida"));
    }

    @Test
    void patchItemDesconocido400() throws Exception {
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        mockMvc.perform(patch("/ejecuciones/" + ejecucion.getId())
                        .cookie(tecnico)
                        .header("Idempotency-Key", "e-item")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"checklist\":[{\"id\":\"no-existe\",\"completado\":true}]}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("solicitud_invalida"));
    }

    @Test
    void patchNaSinJustificacion400() throws Exception {
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        mockMvc.perform(patch("/ejecuciones/" + ejecucion.getId())
                        .cookie(tecnico)
                        .header("Idempotency-Key", "e-na")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"checklist\":[{\"id\":\"i1\",\"resultado\":\"N/A\",\"completado\":true}]}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("evidencia_incompleta"))
                .andExpect(jsonPath("$.mensaje").value("el ítem N/A requiere justificación"));
    }

    @Test
    void patchIdempotenciaReplay() throws Exception {
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        String body = "{\"notas\":\"una nota\"}";

        MvcResult primero = mockMvc.perform(patch("/ejecuciones/" + ejecucion.getId())
                        .cookie(tecnico)
                        .header("Idempotency-Key", "e-replay")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();

        mockMvc.perform(patch("/ejecuciones/" + ejecucion.getId())
                        .cookie(tecnico)
                        .header("Idempotency-Key", "e-replay")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"notas\":\"otra\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.notas").value("una nota"));
    }

    @Test
    void patchIdempotenciaReutilizadaOtraEjecucion409() throws Exception {
        Cookie tecnico = login("carlos.tecnico@fieldflow.demo");
        mockMvc.perform(patch("/ejecuciones/" + ejecucion.getId())
                        .cookie(tecnico)
                        .header("Idempotency-Key", "e-conflicto-ej")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"notas\":\"primera\"}"))
                .andExpect(status().isOk());

        Ejecucion segunda = new Ejecucion();
        segunda.setOt(ot);
        segunda.setTecnico(usuarioRepository.findById(tecnicoId).orElseThrow());
        segunda.setNumeroEjecucion(2);
        segunda.setIniciadaEn(Instant.now());
        segunda = ejecucionRepo.save(segunda);

        mockMvc.perform(patch("/ejecuciones/" + segunda.getId())
                        .cookie(tecnico)
                        .header("Idempotency-Key", "e-conflicto-ej")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"notas\":\"segunda\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("idempotencia_conflicto"));
    }
}
