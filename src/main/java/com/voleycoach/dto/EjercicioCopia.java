package com.voleycoach.dto;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonRawValue;
import com.voleycoach.model.Ejercicio;
import com.voleycoach.model.Nivel;
import com.voleycoach.model.Objetivo;

// La foto de un ejercicio que guarda un bloque (decisión 40). Se serializa a
// la columna ejercicio_copia y se devuelve tal cual en el bloque.
public record EjercicioCopia(
        String nombre,
        Objetivo objetivo,
        String descripcion,
        Nivel nivel,
        Integer duracionMinutos,
        List<String> etiquetas,
        int cantidadJugadoras,
        List<String> materiales,
        @JsonRawValue String dibujo) {

    public static EjercicioCopia de(Ejercicio e) {
        return new EjercicioCopia(
                e.getNombre(), e.getObjetivo(), e.getDescripcion(), e.getNivel(), e.getDuracionMinutos(),
                e.getEtiquetas(), e.getCantidadJugadoras(), e.getMateriales(), e.getDibujo());
    }
}
