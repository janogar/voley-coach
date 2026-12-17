package com.voleycoach.service.excepcion;

// El recurso pedido no existe (404).
public class RecursoNoEncontradoException extends RuntimeException {

    public RecursoNoEncontradoException(String mensaje) {
        super(mensaje);
    }
}
