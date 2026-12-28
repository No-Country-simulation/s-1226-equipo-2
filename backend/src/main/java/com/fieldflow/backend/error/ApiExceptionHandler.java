package com.fieldflow.backend.error;

import com.fieldflow.backend.ot.OtEstado;
import com.fasterxml.jackson.annotation.JsonInclude;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<ErrorBody> badCredentials(BadCredentialsException ex) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(new ErrorBody("no_autorizado", "Credenciales invalidas"));
    }

    @ExceptionHandler(DisabledException.class)
    public ResponseEntity<ErrorBody> disabled(DisabledException ex) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(new ErrorBody("no_autorizado", "Usuario inactivo"));
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ErrorBody> authentication(AuthenticationException ex) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(new ErrorBody("no_autorizado", "Credenciales invalidas"));
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorBody> accessDenied(AccessDeniedException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(new ErrorBody("prohibido", "El usuario no tiene permiso sobre el recurso"));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorBody> validation(MethodArgumentNotValidException ex) {
        String mensaje = ex.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(fe -> fe.getField() + ": " + fe.getDefaultMessage())
                .orElse("Solicitud invalida");
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(new ErrorBody("solicitud_invalida", mensaje));
    }

    @ExceptionHandler(EstadoConflictoException.class)
    public ResponseEntity<ErrorBody> estadoConflicto(EstadoConflictoException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ErrorBody("estado_conflicto", ex.getMessage(), ex.getEstadoActual()));
    }

    @ExceptionHandler(ConflictoException.class)
    public ResponseEntity<ErrorBody> conflicto(ConflictoException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ErrorBody(ex.getCodigo(), ex.getMessage(), ex.getEstadoActual()));
    }

    @ExceptionHandler(AgendaConflictoException.class)
    public ResponseEntity<ErrorBody> agendaConflicto(AgendaConflictoException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ErrorBody("agenda_conflicto", ex.getMessage()));
    }

    @ExceptionHandler(IdempotenciaConflictoException.class)
    public ResponseEntity<ErrorBody> idempotenciaConflicto(IdempotenciaConflictoException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ErrorBody("idempotencia_conflicto", ex.getMessage()));
    }

    @ExceptionHandler(TransicionInvalidaException.class)
    public ResponseEntity<ErrorBody> transicionInvalida(TransicionInvalidaException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(new ErrorBody("transicion_invalida", ex.getMessage()));
    }

    @ExceptionHandler(ReglaNegocioException.class)
    public ResponseEntity<ErrorBody> reglaNegocio(ReglaNegocioException ex) {
        return ResponseEntity.status(HttpStatus.valueOf(ex.getStatus()))
                .body(new ErrorBody(ex.getCodigo(), ex.getMessage()));
    }

    @ExceptionHandler(NoEncontradoException.class)
    public ResponseEntity<ErrorBody> noEncontrado(NoEncontradoException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(new ErrorBody("no_encontrado", ex.getMessage()));
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ErrorBody> archivoGrande(MaxUploadSizeExceededException ex) {
        return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE)
                .body(new ErrorBody("archivo_demasiado_grande", "El archivo supera el tamaño máximo"));
    }

    @ExceptionHandler(org.springframework.web.bind.MissingRequestHeaderException.class)
    public ResponseEntity<ErrorBody> headerFaltante(
            org.springframework.web.bind.MissingRequestHeaderException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(new ErrorBody("solicitud_invalida",
                        "header requerido: " + ex.getHeaderName()));
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorBody> tipoInvalido(MethodArgumentTypeMismatchException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(new ErrorBody("solicitud_invalida",
                        ex.getName() + ": valor inválido"));
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record ErrorBody(String codigo, String mensaje, OtEstado estadoActual) {
        public ErrorBody(String codigo, String mensaje) {
            this(codigo, mensaje, null);
        }
    }
}
