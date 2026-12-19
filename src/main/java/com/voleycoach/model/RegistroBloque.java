package com.voleycoach.model;

import java.util.Objects;

import jakarta.persistence.Embeddable;

// Qué se hizo en un bloque y sus minutos reales (decisión 55).
@Embeddable
public class RegistroBloque {

    private boolean hecho;

    private Integer minutosReales;

    public RegistroBloque() {
    }

    public RegistroBloque(boolean hecho, Integer minutosReales) {
        this.hecho = hecho;
        this.minutosReales = minutosReales;
    }

    public boolean isHecho() {
        return hecho;
    }

    public Integer getMinutosReales() {
        return minutosReales;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof RegistroBloque that)) {
            return false;
        }
        return hecho == that.hecho && Objects.equals(minutosReales, that.minutosReales);
    }

    @Override
    public int hashCode() {
        return Objects.hash(hecho, minutosReales);
    }
}
