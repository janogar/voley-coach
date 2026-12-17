package com.voleycoach.dto;

import java.time.Instant;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonRawValue;
import com.voleycoach.model.Ejercicio;
import com.voleycoach.model.Nivel;
import com.voleycoach.model.Objetivo;

// El ejercicio completo, con el dibujo tal como está guardado y el número de
// versión que el PUT tiene que devolver.
public record EjercicioResponse(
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
        @JsonRawValue String dibujo) {

    public static EjercicioResponse de(Ejercicio e) {
        return new EjercicioResponse(
                e.getId(), e.getNombre(), e.getObjetivo(), e.getDescripcion(), e.getNivel(),
                e.getDuracionMinutos(), e.getEtiquetas(), e.getCantidadJugadoras(), e.getMateriales(),
                e.getVersion(), e.getCreadoEn(), e.getActualizadoEn(), e.getDibujo());
    }
}
