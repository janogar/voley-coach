package com.voleycoach.service.excepcion;

// Los datos enviados no son válidos (400).
public class DatosInvalidosException extends RuntimeException {

    public DatosInvalidosException(String mensaje) {
        super(mensaje);
    }
}
