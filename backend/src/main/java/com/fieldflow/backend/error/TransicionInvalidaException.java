package com.fieldflow.backend.error;

/** 400 transicion_invalida: el evento no corresponde al par de estados. */
public class TransicionInvalidaException extends RuntimeException {

    public TransicionInvalidaException(String mensaje) {
        super(mensaje);
    }
}
