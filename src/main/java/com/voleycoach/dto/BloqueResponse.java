package com.voleycoach.dto;

import com.fasterxml.jackson.annotation.JsonRawValue;
import com.voleycoach.model.Bloque;
import com.voleycoach.model.TipoBloque;

// ejercicioId es null en un bloque libre y si el ejercicio de origen ya se
// borró. ejercicio es la copia con su dibujo, tal como está guardada (null en
// un bloque libre).
public record BloqueResponse(
        int id,
        TipoBloque tipo,
        String titulo,
        Integer duracionMinutos,
        String notas,
        Integer ejercicioId,
        @JsonRawValue String ejercicio) {

    public static BloqueResponse de(Bloque b) {
        return new BloqueResponse(
                b.getId(), b.getTipo(), b.getTitulo(), b.getDuracionMinutos(), b.getNotas(),
                b.getEjercicioId(), b.getEjercicioCopia());
    }
}
