package com.voleycoach.dto;

import java.time.Instant;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonRawValue;
import com.voleycoach.model.Nivel;
import com.voleycoach.model.Objetivo;

// Un ejercicio en la lista de la biblioteca: todo menos el dibujo completo.
// materiales: tipos de elemento del dibujo, sin repetir (decisión 32).
// miniatura: versión reducida del dibujo (decisión 68).
public record EjercicioResumenResponse(
        int id,
        String nombre,
        Objetivo objetivo,
        String descripcion,
        Nivel nivel,
        Integer duracionMinutos,
        List<String> etiquetas,
        int cantidadJugadoras,
        List<String> materiales,
        int version,
        Instant creadoEn,
        Instant actualizadoEn,
        @JsonRawValue String miniatura) {
}
