package com.voleycoach.service.excepcion;

// La acción choca con el estado actual, por ejemplo un email repetido (409).
public class ConflictoException extends RuntimeException {

    public ConflictoException(String mensaje) {
        super(mensaje);
    }
}
