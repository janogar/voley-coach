package com.voleycoach.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.voleycoach.model.EstadoEntrenamiento;

// Un entrenamiento en la lista: sin los bloques.
public record EntrenamientoResumenResponse(
        int id,
        int equipoId,
        String equipoNombre,
        LocalDate fecha,
        @JsonFormat(pattern = "HH:mm") LocalTime hora,
        String objetivo,
        EstadoEntrenamiento estado,
        int version,
        Instant creadoEn,
        Instant actualizadoEn) {
}
