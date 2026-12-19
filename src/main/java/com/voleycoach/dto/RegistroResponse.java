package com.voleycoach.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.voleycoach.model.EstadoEntrenamiento;

// Todo lo que necesita la pantalla de registro en un solo pedido (T36 lo descarga).
// notaGeneral, version, creadoEn y actualizadoEn son null si todavía no se guardó.
public record RegistroResponse(
        int entrenamientoId,
        int equipoId,
        String equipoNombre,
        LocalDate fecha,
        @JsonFormat(pattern = "HH:mm") LocalTime hora,
        String objetivo,
        EstadoEntrenamiento estado,
        String notaGeneral,
        Integer version,
        Instant creadoEn,
        Instant actualizadoEn,
        List<RegistroBloqueResponse> bloques,
        List<RegistroJugadoraResponse> jugadoras) {
}
