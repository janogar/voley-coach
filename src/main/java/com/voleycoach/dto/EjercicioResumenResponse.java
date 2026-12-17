package com.voleycoach.dto;

import java.time.Instant;
import java.util.List;

import com.voleycoach.model.Nivel;
import com.voleycoach.model.Objetivo;

// Un ejercicio en la lista de la biblioteca: todo menos el dibujo.
// materiales: tipos de elemento del dibujo, sin repetir (decisión 32).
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
        Instant actualizadoEn) {
}
