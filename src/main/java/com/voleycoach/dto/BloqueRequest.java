package com.voleycoach.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

// Un bloque dentro del PUT de un entrenamiento. Los textos se recortan y en
// blanco quedan null.
// Con id es un bloque que ya existía (ejercicioId se ignora, y el título
// también si es con ejercicio). Sin id es nuevo: con ejercicioId es un
// ejercicio de la biblioteca (el título se ignora), sin él es libre.
// asignaciones: la jugadora real de cada jugadora del dibujo (decisión 41).
// Sin la lista (null) el bloque conserva las que tenía; una lista vacía las
// quita todas.
public record BloqueRequest(
        Integer id,
        Integer ejercicioId,
        @Size(max = 100) String titulo,
        @Min(1) @Max(180) Integer duracionMinutos,
        @Size(max = 4000) String notas,
        List<@NotNull @Valid AsignacionRequest> asignaciones) {

    public BloqueRequest {
        titulo = titulo == null || titulo.isBlank() ? null : titulo.trim();
        notas = notas == null || notas.isBlank() ? null : notas.trim();
    }
}
