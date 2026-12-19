package com.voleycoach.dto;

import com.voleycoach.model.Asistencia;
import com.voleycoach.model.Puesto;

// Una jugadora en la respuesta del registro (activas y las que ya tengan datos).
public record RegistroJugadoraResponse(
        int jugadoraId,
        String nombre,
        Integer numero,
        Puesto puesto,
        boolean activa,
        Asistencia asistencia,
        String nota) {
}
