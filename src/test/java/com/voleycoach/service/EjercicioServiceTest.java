package com.voleycoach.service;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

// Nombre de la copia al duplicar: el resto se prueba por la API
// (controller/EjercicioControllerTest).
class EjercicioServiceTest {

    @Test
    void unNombreCortoSoloSumaElSufijo() {
        assertThat(EjercicioService.nombreDeCopia("Recepción")).isEqualTo("Recepción (copia)");
    }

    @Test
    void unNombreLargoSeRecortaSinPerderElSufijoNiDejarEspacios() {
        String nombre = "a".repeat(91) + " " + "b".repeat(8);

        assertThat(EjercicioService.nombreDeCopia(nombre)).isEqualTo("a".repeat(91) + " (copia)");
        assertThat(EjercicioService.nombreDeCopia("c".repeat(100))).hasSize(100).endsWith(" (copia)");
    }

    @Test
    void noPartePorLaMitadUnEmoji() {
        // El emoji ocupa las posiciones 91 y 92: el corte en 92 lo partiría.
        String nombre = "a".repeat(91) + "🏐" + "b".repeat(7);

        assertThat(EjercicioService.nombreDeCopia(nombre)).isEqualTo("a".repeat(91) + " (copia)");
    }
}
