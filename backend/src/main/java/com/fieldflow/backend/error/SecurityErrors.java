package com.fieldflow.backend.error;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

public final class SecurityErrors {

    private SecurityErrors() {}

    public static void write(HttpServletResponse response, int status, String codigo, String mensaje)
            throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        response.getWriter()
                .write("{\"codigo\":\"" + codigo + "\",\"mensaje\":\"" + mensaje + "\"}");
    }

    @Component
    public static class JsonAuthenticationEntryPoint implements AuthenticationEntryPoint {

        @Override
        public void commence(
                HttpServletRequest request,
                HttpServletResponse response,
                AuthenticationException authException) throws IOException {
            write(response, HttpServletResponse.SC_UNAUTHORIZED, "no_autorizado", "Sesion ausente o invalida");
        }
    }

    @Component
    public static class JsonAccessDeniedHandler implements AccessDeniedHandler {

        @Override
        public void handle(
                HttpServletRequest request,
                HttpServletResponse response,
                AccessDeniedException accessDeniedException) throws IOException {
            write(response, HttpServletResponse.SC_FORBIDDEN, "prohibido", "El usuario no tiene permiso sobre el recurso");
        }
    }
}
