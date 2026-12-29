package com.fieldflow.backend.error;

/** 409 idempotencia_conflicto: Idempotency-Key reusada con otro contenido. */
public class IdempotenciaConflictoException extends RuntimeException {

    public IdempotenciaConflictoException(String mensaje) {
        super(mensaje);
    }
}
