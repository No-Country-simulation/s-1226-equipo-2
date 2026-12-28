package com.fieldflow.backend.auth;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fieldflow.backend.user.Rol;
import com.fieldflow.backend.user.Usuario;
import com.fieldflow.backend.user.UsuarioRepository;
import java.util.UUID;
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
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void seed() {
        usuarioRepository.deleteAll();
        crear("admin@fieldflow.demo", "FieldFlow123!", Rol.ADMIN, "Diana Admin");
        crear("carlos.tecnico@fieldflow.demo", "FieldFlow123!", Rol.TECNICO, "Carlos Mendez");
    }

    private void crear(String email, String password, Rol rol, String nombre) {
        Usuario u = new Usuario();
        u.setId(UUID.randomUUID());
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(password));
        u.setRol(rol);
        u.setNombre(nombre);
        u.setActivo(true);
        usuarioRepository.save(u);
    }

    private String json(String email, String password) throws Exception {
        return objectMapper.writeValueAsString(new LoginRequest(email, password));
    }

    private Cookie loginCookie(String email, String password) throws Exception {
        MvcResult login = mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(email, password)))
                .andExpect(status().isOk())
                .andReturn();
        Cookie cookie = login.getResponse().getCookie(AuthController.COOKIE_NAME);
        if (cookie == null) {
            throw new IllegalStateException("No session cookie after login");
        }
        return cookie;
    }

    @Test
    void loginAdminOk() throws Exception {
        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("admin@fieldflow.demo", "FieldFlow123!")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.perfil.rol").value("admin"))
                .andExpect(jsonPath("$.perfil.nombre").value("Diana Admin"))
                .andExpect(jsonPath("$.perfil.id").exists())
                .andExpect(jsonPath("$.expires_at").exists())
                .andExpect(cookie().exists(AuthController.COOKIE_NAME))
                .andExpect(cookie().httpOnly(AuthController.COOKIE_NAME, true));
    }

    @Test
    void loginTecnicoOk() throws Exception {
        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("carlos.tecnico@fieldflow.demo", "FieldFlow123!")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.perfil.rol").value("tecnico"));
    }

    @Test
    void loginPasswordMala401() throws Exception {
        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("admin@fieldflow.demo", "otraClave1")))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.codigo").value("no_autorizado"));
    }

    @Test
    void loginEmailInexistente401() throws Exception {
        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("no@existe.demo", "FieldFlow123!")))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.codigo").value("no_autorizado"));
    }

    @Test
    void loginCamposInvalidos400() throws Exception {
        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("no-es-email", "corto")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("solicitud_invalida"));
    }

    @Test
    void meSinSesion401() throws Exception {
        mockMvc.perform(get("/auth/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void meConSesion200() throws Exception {
        Cookie session = loginCookie("carlos.tecnico@fieldflow.demo", "FieldFlow123!");

        mockMvc.perform(get("/auth/me").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rol").value("tecnico"))
                .andExpect(jsonPath("$.email").doesNotExist())
                .andExpect(jsonPath("$.id").exists())
                .andExpect(jsonPath("$.nombre").value("Carlos Mendez"));
    }

    @Test
    void logoutInvalidaSesion() throws Exception {
        Cookie session = loginCookie("admin@fieldflow.demo", "FieldFlow123!");

        mockMvc.perform(post("/auth/logout").cookie(session))
                .andExpect(status().isNoContent())
                .andExpect(cookie().maxAge(AuthController.COOKIE_NAME, 0));

        mockMvc.perform(get("/auth/me").cookie(session))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void otsAdminSoloRolAdmin() throws Exception {
        Cookie tecnico = loginCookie("carlos.tecnico@fieldflow.demo", "FieldFlow123!");

        mockMvc.perform(get("/ots").cookie(tecnico))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.codigo").value("prohibido"));

        Cookie admin = loginCookie("admin@fieldflow.demo", "FieldFlow123!");

        mockMvc.perform(get("/ots").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isArray())
                .andExpect(jsonPath("$.page").value(1));
    }
}
