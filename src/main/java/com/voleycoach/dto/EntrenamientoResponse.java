package com.voleycoach.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.voleycoach.model.Entrenamiento;
import com.voleycoach.model.EstadoEntrenamiento;

// El entrenamiento completo, con sus bloques en orden y el número de versión
// que el PUT tiene que devolver.
public record EntrenamientoResponse(
        int id,
        int equipoId,
        String equipoNombre,
        LocalDate fecha,
        @JsonFormat(pattern = "HH:mm") LocalTime hora,
        String objetivo,
        EstadoEntrenamiento estado,
        int version,
        Instant creadoEn,
        Instant actualizadoEn,
        List<BloqueResponse> bloques) {

    public static EntrenamientoResponse de(Entrenamiento e) {
        return new EntrenamientoResponse(
                e.getId(), e.getEquipo().getId(), e.getEquipo().getNombre(), e.getFecha(), e.getHora(),
                e.getObjetivo(), e.getEstado(), e.getVersion(), e.getCreadoEn(), e.getActualizadoEn(),
                e.getBloques().stream().map(BloqueResponse::de).toList());
    }
}
