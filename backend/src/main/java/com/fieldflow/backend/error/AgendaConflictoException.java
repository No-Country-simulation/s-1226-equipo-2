package com.fieldflow.backend.error;

/** 409 agenda_conflicto: el técnico ya tiene una OT en esa ventana. */
public class AgendaConflictoException extends RuntimeException {

    public AgendaConflictoException() {
        super("el técnico ya tiene una OT en esa ventana");
    }
}
