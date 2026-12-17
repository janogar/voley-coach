package com.voleycoach.service.excepcion;

// La acción no está permitida para este usuario ahora (403).
public class AccesoDenegadoException extends RuntimeException {

    public AccesoDenegadoException(String mensaje) {
        super(mensaje);
    }
}
