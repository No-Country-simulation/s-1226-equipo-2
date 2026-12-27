package com.fieldflow.backend.error;

import com.fieldflow.backend.ot.OtEstado;

/** 409 con código propio (p. ej. conformidad_conflicto) y estado_actual opcional. */
public class ConflictoException extends RuntimeException {

    private final String codigo;
    private final OtEstado estadoActual;

    public ConflictoException(String codigo, String mensaje) {
        this(codigo, mensaje, null);
    }

    public ConflictoException(String codigo, String mensaje, OtEstado estadoActual) {
        super(mensaje);
        this.codigo = codigo;
        this.estadoActual = estadoActual;
    }

    public String getCodigo() {
        return codigo;
    }

    public OtEstado getEstadoActual() {
        return estadoActual;
    }
}
