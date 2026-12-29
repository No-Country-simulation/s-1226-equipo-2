package com.fieldflow.backend.error;

/** 400/409 regla de negocio violada (motivo faltante, puerta de evidencia, etc.). */
public class ReglaNegocioException extends RuntimeException {

    private final String codigo;
    private final int status;

    public ReglaNegocioException(String codigo, String mensaje) {
        this(codigo, mensaje, 400);
    }

    public ReglaNegocioException(String codigo, String mensaje, int status) {
        super(mensaje);
        this.codigo = codigo;
        this.status = status;
    }

    public String getCodigo() {
        return codigo;
    }

    public int getStatus() {
        return status;
    }
}
