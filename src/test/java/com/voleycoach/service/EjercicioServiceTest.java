package com.voleycoach.service;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

// Nombre de la copia al duplicar y cálculo de la miniatura en ControlDibujo:
// el resto se prueba por la API (controller/EjercicioControllerTest).
class EjercicioServiceTest {

    private final JsonMapper jsonMapper = new JsonMapper();
    private final ControlDibujo controlDibujo = new ControlDibujo(jsonMapper);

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

    @Test
    void miniaturaConMovimientosConservaSoloPosicionesInicialesYPrimerMovimiento() {
        String dibujo = """
                {
                  "version": 1,
                  "elementos": [
                    { "id": "j1", "tipo": "jugadora", "puesto": "armadora" },
                    { "id": "j2", "tipo": "jugadora", "puesto": "punta" },
                    { "id": "p1", "tipo": "pelota" },
                    { "id": "c1", "tipo": "cono", "color": "naranja" },
                    { "id": "o1", "tipo": "cono", "color": "amarillo" },
                    { "id": "s1", "tipo": "pelota" }
                  ],
                  "pasos": [
                    {
                      "duracionMs": 1500,
                      "posiciones": {
                        "j1": { "x": 6, "y": 8.0 },
                        "j2": { "x": 2.0, "y": 7.0 },
                        "p1": { "x": 4.5, "y": 2.0 },
                        "c1": { "x": 1.0, "y": 5.0 },
                        "o1": { "x": 3.0, "y": 3.0, "visible": false }
                      }
                    },
                    {
                      "duracionMs": 1200,
                      "posiciones": {
                        "j1": { "x": 6.0, "y": 8 },
                        "j2": { "y": 5.0 },
                        "p1": { "x": 6.0, "y": 8.0, "recorrido": "pase", "curva": { "x": 5.5, "y": 5.0 } },
                        "c1": { "x": 9.0, "y": 9.0, "visible": false },
                        "s1": { "x": 1.0, "y": 1.0 }
                      }
                    },
                    {
                      "duracionMs": 1000,
                      "posiciones": {
                        "j1": { "x": 1.0, "y": 1.0 }
                      }
                    }
                  ]
                }
                """;

        JsonNode miniatura = jsonMapper.readTree(controlDibujo.controlar(jsonMapper.readTree(dibujo)).miniatura());

        assertThat(miniatura.get("version").asInt()).isEqualTo(1);
        assertThat(miniatura.get("elementos")).extracting(el -> el.get("id").asString())
                .containsExactly("j1", "j2", "p1", "c1");
        assertThat(miniatura.get("pasos")).hasSize(2);
        assertThat(miniatura.get("pasos").get(0).has("duracionMs")).isFalse();
        assertThat(miniatura.get("pasos").get(0).get("posiciones").propertyNames())
                .containsExactlyInAnyOrder("j1", "j2", "p1", "c1");
        assertThat(miniatura.get("pasos").get(1).has("duracionMs")).isFalse();
        assertThat(miniatura.get("pasos").get(1).get("posiciones").propertyNames())
                .containsExactlyInAnyOrder("j2", "p1");
        assertThat(miniatura.get("pasos").get(1).get("posiciones").get("p1").get("recorrido").asString())
                .isEqualTo("pase");
        assertThat(miniatura.get("pasos").get(1).get("posiciones").get("p1").get("curva").get("x").asDouble())
                .isEqualTo(5.5);
    }

    @Test
    void miniaturaSinMovimientosTieneUnSoloPaso() {
        String unPaso = """
                {
                  "version": 1,
                  "elementos": [
                    { "id": "j1", "tipo": "jugadora", "puesto": "libero" },
                    { "id": "o1", "tipo": "cono" }
                  ],
                  "pasos": [
                    { "duracionMs": 1500, "posiciones": { "j1": { "x": 4, "y": 6 } } }
                  ]
                }
                """;
        String sinCambiosEnPaso1 = """
                {
                  "version": 1,
                  "elementos": [
                    { "id": "j1", "tipo": "jugadora", "puesto": "libero" },
                    { "id": "c1", "tipo": "cono" }
                  ],
                  "pasos": [
                    { "posiciones": { "j1": { "x": 6, "y": 8.0 }, "c1": { "x": 1, "y": 2 } } },
                    { "posiciones": { "j1": { "x": 6.0, "y": 8 }, "c1": { "visible": false } } }
                  ]
                }
                """;

        JsonNode m1 = jsonMapper.readTree(controlDibujo.controlar(jsonMapper.readTree(unPaso)).miniatura());
        JsonNode m2 = jsonMapper.readTree(controlDibujo.controlar(jsonMapper.readTree(sinCambiosEnPaso1)).miniatura());

        assertThat(m1.get("elementos")).extracting(el -> el.get("id").asString()).containsExactly("j1");
        assertThat(m1.get("pasos")).hasSize(1);
        assertThat(m1.get("pasos").get(0).has("duracionMs")).isFalse();
        assertThat(m2.get("elementos")).extracting(el -> el.get("id").asString()).containsExactly("j1", "c1");
        assertThat(m2.get("pasos")).hasSize(1);
    }

    @Test
    void miniaturaVaciaYSinPosicionesEnPaso0() {
        JsonNode vacia = jsonMapper.readTree(ControlDibujo.VACIO.miniatura());
        JsonNode sinPosiciones = jsonMapper.readTree(
                controlDibujo.controlar(jsonMapper.readTree("""
                        {
                          "version": 1,
                          "elementos": [{ "id": "p1", "tipo": "pelota" }],
                          "pasos": [{}]
                        }
                        """)).miniatura());

        assertThat(vacia.get("version").asInt()).isEqualTo(1);
        assertThat(vacia.get("elementos")).isEmpty();
        assertThat(vacia.get("pasos")).hasSize(1);
        assertThat(vacia.get("pasos").get(0).get("posiciones")).isEmpty();
        assertThat(sinPosiciones).isEqualTo(vacia);
    }
}
