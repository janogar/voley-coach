package com.voleycoach.dto;

import java.util.Comparator;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonRawValue;
import com.voleycoach.model.Bloque;
import com.voleycoach.model.TipoBloque;

// ejercicioId es null en un bloque libre y si el ejercicio de origen ya se
// borró. ejercicio es la copia con su dibujo, tal como está guardada (null en
// un bloque libre). asignaciones va ordenada por elementoId y vacía si no hay.
public record BloqueResponse(
        int id,
        TipoBloque tipo,
        String titulo,
        Integer duracionMinutos,
        String notas,
        Integer ejercicioId,
        @JsonRawValue String ejercicio,
        List<AsignacionResponse> asignaciones) {

    public static BloqueResponse de(Bloque b) {
        return new BloqueResponse(
                b.getId(), b.getTipo(), b.getTitulo(), b.getDuracionMinutos(), b.getNotas(),
                b.getEjercicioId(), b.getEjercicioCopia(),
                b.getAsignaciones().entrySet().stream()
                        .map(a -> new AsignacionResponse(a.getKey(), a.getValue().getId(), a.getValue().getNombre()))
                        .sorted(Comparator.comparing(AsignacionResponse::elementoId))
                        .toList());
    }
}
