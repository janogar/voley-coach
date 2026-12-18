package com.voleycoach.dto;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

// Cuerpo de POST /api/entrenamientos. El objetivo se recorta y en blanco queda
// vacío (null); la hora se trunca a minutos, así la API siempre responde "HH:mm".
public record EntrenamientoRequest(
        @NotNull Integer equipoId,
        @NotNull LocalDate fecha,
        LocalTime hora,
        @Size(max = 500) String objetivo) {

    public EntrenamientoRequest {
        hora = hora == null ? null : hora.truncatedTo(ChronoUnit.MINUTES);
        objetivo = objetivo == null || objetivo.isBlank() ? null : objetivo.trim();
    }
}
