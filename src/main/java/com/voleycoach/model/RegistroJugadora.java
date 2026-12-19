package com.voleycoach.model;

import java.util.Objects;

import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;

// Asistencia y nota de una jugadora en un entrenamiento (decisiones 56 y 57).
@Embeddable
public class RegistroJugadora {

    @Enumerated(EnumType.STRING)
    private Asistencia asistencia;

    private String nota;

    public RegistroJugadora() {
    }

    public RegistroJugadora(Asistencia asistencia, String nota) {
        this.asistencia = asistencia;
        this.nota = nota;
    }

    public Asistencia getAsistencia() {
        return asistencia;
    }

    public String getNota() {
        return nota;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof RegistroJugadora that)) {
            return false;
        }
        return asistencia == that.asistencia && Objects.equals(nota, that.nota);
    }

    @Override
    public int hashCode() {
        return Objects.hash(asistencia, nota);
    }
}
