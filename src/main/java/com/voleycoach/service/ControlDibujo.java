package com.voleycoach.service;

import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Component;

import com.voleycoach.service.excepcion.DatosInvalidosException;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

// Control liviano del dibujo de un ejercicio (decisión 33) y lo que se calcula
// de él al guardar (decisión 32). La forma de cada elemento (colores, tamaños,
// coordenadas) la controla la web. Formato: diseno.md, sección 6.
@Component
public class ControlDibujo {

    public static final int TAMANO_MAXIMO = 512 * 1024;


    private static final Set<String> TIPOS = Set.of(
            "jugadora", "pelota", "carrito", "cono", "aro", "aroBasquet",
            "varilla", "tape", "flecha", "zona", "texto");

    // En este orden aparecen en la lista de materiales.
    private static final List<String> MATERIALES = List.of(
            "pelota", "carrito", "cono", "aro", "aroBasquet", "varilla", "tape");

    private final JsonMapper jsonMapper;

    public ControlDibujo(JsonMapper jsonMapper) {
        this.jsonMapper = jsonMapper;
    }

    // El dibujo listo para guardar, con su miniatura, la cantidad de jugadoras y los materiales.
    public record DibujoControlado(String json, String miniatura, int cantidadJugadoras, List<String> materiales) {
    }

    // El de un ejercicio nuevo sin dibujo: versión 1, sin elementos y un paso
    // sin posiciones.
    private static final String JSON_VACIO =
            "{\"version\": 1, \"elementos\": [], \"pasos\": [{\"posiciones\": {}}]}";

    public static final DibujoControlado VACIO = new DibujoControlado(
            JSON_VACIO, JSON_VACIO, 0, List.of());

    // DatosInvalidosException (400) si no pasa el control.
    public DibujoControlado controlar(JsonNode dibujo) {
        if (dibujo == null || !dibujo.isObject()) {
            throw invalido("tiene que ser un objeto");
        }
        String json = jsonMapper.writeValueAsString(dibujo);
        if (json.getBytes(StandardCharsets.UTF_8).length > TAMANO_MAXIMO) {
            throw invalido("pasa de 512 KB");
        }
        JsonNode version = dibujo.get("version");
        if (version == null || !version.isIntegralNumber() || version.asLong() != 1) {
            throw invalido("la versión tiene que ser 1");
        }

        JsonNode elementos = dibujo.get("elementos");
        if (elementos == null || !elementos.isArray()) {
            throw invalido("falta la lista de elementos");
        }
        Set<String> ids = new HashSet<>();
        int cantidadJugadoras = 0;
        Set<String> tiposUsados = new HashSet<>();
        for (JsonNode elemento : elementos) {
            JsonNode id = elemento.get("id");
            if (id == null || !id.isString() || id.asString().isEmpty()) {
                throw invalido("hay un elemento sin id");
            }
            if (!ids.add(id.asString())) {
                throw invalido("hay dos elementos con el id " + id.asString());
            }
            JsonNode tipo = elemento.get("tipo");
            if (tipo == null || !tipo.isString() || !TIPOS.contains(tipo.asString())) {
                throw invalido("el elemento " + id.asString() + " no tiene un tipo conocido");
            }
            tiposUsados.add(tipo.asString());
            if (tipo.asString().equals("jugadora") && !esCoach(elemento)) {
                cantidadJugadoras++;
            }
        }

        JsonNode pasos = dibujo.get("pasos");
        if (pasos == null || !pasos.isArray() || pasos.isEmpty()) {
            throw invalido("tiene que tener al menos un paso");
        }
        for (JsonNode paso : pasos) {
            if (!paso.isObject()) {
                throw invalido("hay un paso que no es un objeto");
            }
            JsonNode posiciones = paso.get("posiciones");
            if (posiciones == null) {
                continue;
            }
            if (!posiciones.isObject()) {
                throw invalido("hay un paso con posiciones que no son un objeto");
            }
            for (Map.Entry<String, JsonNode> posicion : posiciones.properties()) {
                if (!ids.contains(posicion.getKey())) {
                    throw invalido("hay una posición del elemento " + posicion.getKey() + ", que no existe");
                }
            }
        }

        List<String> materiales = MATERIALES.stream().filter(tiposUsados::contains).toList();
        String miniatura = construirMiniatura(elementos, pasos);
        return new DibujoControlado(json, miniatura, cantidadJugadoras, materiales);
    }

    // Posiciones iniciales visibles y flechas del primer movimiento (decisión 68).
    private String construirMiniatura(JsonNode elementos, JsonNode pasos) {
        ObjectNode paso0 = jsonMapper.createObjectNode();
        JsonNode posiciones0 = pasos.get(0).get("posiciones");
        if (posiciones0 != null && posiciones0.isObject()) {
            for (Map.Entry<String, JsonNode> entrada : posiciones0.properties()) {
                if (esPosicionVisible(entrada.getValue())) {
                    paso0.set(entrada.getKey(), entrada.getValue());
                }
            }
        }

        ArrayNode elementosMiniatura = jsonMapper.createArrayNode();
        for (JsonNode elemento : elementos) {
            if (paso0.has(elemento.get("id").asString())) {
                elementosMiniatura.add(elemento);
            }
        }

        ObjectNode paso1 = jsonMapper.createObjectNode();
        if (pasos.size() >= 2) {
            JsonNode posiciones1 = pasos.get(1).get("posiciones");
            if (posiciones1 != null && posiciones1.isObject()) {
                for (Map.Entry<String, JsonNode> entrada : posiciones1.properties()) {
                    JsonNode pos0 = paso0.get(entrada.getKey());
                    JsonNode pos1 = entrada.getValue();
                    if (pos0 != null && pos1.isObject() && !esOculto(pos1) && seMovio(pos0, pos1)) {
                        paso1.set(entrada.getKey(), pos1);
                    }
                }
            }
        }

        ArrayNode pasosMiniatura = jsonMapper.createArrayNode();
        ObjectNode primerPaso = jsonMapper.createObjectNode();
        primerPaso.set("posiciones", paso0);
        pasosMiniatura.add(primerPaso);
        if (!paso1.isEmpty()) {
            ObjectNode segundoPaso = jsonMapper.createObjectNode();
            segundoPaso.set("posiciones", paso1);
            pasosMiniatura.add(segundoPaso);
        }

        ObjectNode miniatura = jsonMapper.createObjectNode();
        miniatura.put("version", 1);
        miniatura.set("elementos", elementosMiniatura);
        miniatura.set("pasos", pasosMiniatura);
        return jsonMapper.writeValueAsString(miniatura);
    }

    private static boolean esPosicionVisible(JsonNode posicion) {
        return posicion.isObject()
                && esNumero(posicion.get("x"))
                && esNumero(posicion.get("y"))
                && !esOculto(posicion);
    }

    private static boolean seMovio(JsonNode origen, JsonNode destino) {
        return cambioCoordenada(origen.get("x"), destino.get("x"))
                || cambioCoordenada(origen.get("y"), destino.get("y"));
    }

    private static boolean cambioCoordenada(JsonNode origen, JsonNode destino) {
        return esNumero(destino) && origen.decimalValue().compareTo(destino.decimalValue()) != 0;
    }

    private static boolean esNumero(JsonNode valor) {
        return valor != null && valor.isNumber();
    }

    private static boolean esOculto(JsonNode posicion) {
        JsonNode visible = posicion.get("visible");
        return visible != null && visible.isBoolean() && !visible.asBoolean();
    }

    private static boolean esCoach(JsonNode jugadora) {
        JsonNode puesto = jugadora.get("puesto");
        return puesto != null && puesto.isString() && puesto.asString().equals("coach");
    }

    private static DatosInvalidosException invalido(String motivo) {
        return new DatosInvalidosException("El dibujo no es válido: " + motivo + ".");
    }
}
