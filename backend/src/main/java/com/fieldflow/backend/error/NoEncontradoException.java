package com.fieldflow.backend.error;

/** 404 no_encontrado: recurso inexistente. */
public class NoEncontradoException extends RuntimeException {

    public NoEncontradoException(String mensaje) {
        super(mensaje);
    }
}
