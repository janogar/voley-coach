package com.voleycoach.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

// Un bloque dentro del PUT de un entrenamiento. Los textos se recortan y en
// blanco quedan null.
// Con id es un bloque que ya existía (ejercicioId se ignora, y el título
// también si es con ejercicio). Sin id es nuevo: con ejercicioId es un
// ejercicio de la biblioteca (el título se ignora), sin él es libre.
public record BloqueRequest(
        Integer id,
        Integer ejercicioId,
        @Size(max = 100) String titulo,
        @Min(1) @Max(180) Integer duracionMinutos,
        @Size(max = 4000) String notas) {

    public BloqueRequest {
        titulo = titulo == null || titulo.isBlank() ? null : titulo.trim();
        notas = notas == null || notas.isBlank() ? null : notas.trim();
    }
}
