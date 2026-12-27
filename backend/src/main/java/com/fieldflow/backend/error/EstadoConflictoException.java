package com.fieldflow.backend.error;

import com.fieldflow.backend.ot.OtEstado;

/** 409 estado_conflicto: estado_esperado no coincide con el estado actual. */
public class EstadoConflictoException extends RuntimeException {

    private final OtEstado estadoActual;

    public EstadoConflictoException(OtEstado esperado, OtEstado actual) {
        super("estado_esperado=" + esperado.value()
                + " no coincide con estado actual=" + actual.value());
        this.estadoActual = actual;
    }

    public OtEstado getEstadoActual() {
        return estadoActual;
    }
}
