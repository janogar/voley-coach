package com.voleycoach.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import javax.sql.DataSource;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.jayway.jsonpath.JsonPath;
import com.voleycoach.model.Ejercicio;
import com.voleycoach.model.Rol;
import com.voleycoach.model.Usuario;
import com.voleycoach.repository.EjercicioRepository;
import com.voleycoach.service.ControlDibujo;
import com.voleycoach.support.ApiTest;

import tools.jackson.databind.json.JsonMapper;

// Los seis endpoints de /api/ejercicios: datos, control del dibujo, cálculo de
// jugadoras y materiales, versión (409) y que cada uno vea solo los suyos.
class EjercicioControllerTest extends ApiTest {

    @Autowired
    JsonMapper jsonMapper;

    @Autowired
    EjercicioRepository ejercicios;

    @Autowired
    ControlDibujo controlDibujo;

    @Autowired
    DataSource dataSource;

    // Dos jugadoras, una coach, pelotas repetidas, un cono, una varilla y
    // marcas que no son material.
    private static final String DIBUJO = """
            {
              "version": 1,
              "elementos": [
                { "id": "j1", "tipo": "jugadora", "puesto": "armadora" },
                { "id": "j2", "tipo": "jugadora", "puesto": "punta" },
                { "id": "co", "tipo": "jugadora", "puesto": "coach" },
                { "id": "v1", "tipo": "varilla" },
                { "id": "p1", "tipo": "pelota" },
                { "id": "p2", "tipo": "pelota" },
                { "id": "c1", "tipo": "cono", "color": "naranja" },
                { "id": "f1", "tipo": "flecha" },
                { "id": "t1", "tipo": "texto", "texto": "Zona 4" }
              ],
              "pasos": [
                { "duracionMs": 1500, "posiciones": { "j1": { "x": 6.0, "y": 8.0 }, "p1": { "x": 4.5, "y": 2.0 } } },
                { "duracionMs": 1200, "posiciones": { "p1": { "x": 6.0, "y": 8.0, "recorrido": "pase" },
                                                      "c1": { "visible": false } } }
              ]
            }
            """;

    // Datos válidos de un ejercicio, para cambiar en cada test.
    private Map<String, Object> datos(String nombre) {
        Map<String, Object> datos = new LinkedHashMap<>();
        datos.put("nombre", nombre);
        datos.put("objetivo", "RECEPCION");
        datos.put("nivel", "INTERMEDIO");
        return datos;
    }

    private Map<String, Object> conDibujo(Map<String, Object> datos, String dibujo) {
        datos.put("dibujo", jsonMapper.readTree(dibujo));
        return datos;
    }

    private ResultActions crear(Usuario usuario, Map<String, Object> datos) throws Exception {
        return mvc.perform(post("/api/ejercicios")
                .with(conCredenciales(usuario))
                .contentType(MediaType.APPLICATION_JSON)
                .content(jsonMapper.writeValueAsString(datos)));
    }

    private ResultActions modificar(Usuario usuario, int id, Map<String, Object> datos) throws Exception {
        return mvc.perform(put("/api/ejercicios/" + id)
                .with(conCredenciales(usuario))
                .contentType(MediaType.APPLICATION_JSON)
                .content(jsonMapper.writeValueAsString(datos)));
    }

    private int idCreado(Usuario usuario, Map<String, Object> datos) throws Exception {
        return leer(crear(usuario, datos).andExpect(status().isCreated()), "$.id");
    }

    private static <T> T leer(ResultActions resultado, String ruta) throws Exception {
        return JsonPath.read(resultado.andReturn().getResponse().getContentAsString(), ruta);
    }

    @Test
    void crearSinDibujoGuardaUnoVacioYRecortaLosTextos() throws Exception {
        Usuario coach = usuario("coach-crear@test", Rol.COACH);
        Map<String, Object> datos = datos("  Recepción en W  ");
        datos.put("descripcion", "   ");
        datos.put("duracionMinutos", 15);
        datos.put("etiquetas", List.of(" saque flotado ", "en W", "saque flotado"));

        ResultActions resultado = crear(coach, datos)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nombre").value("Recepción en W"))
                .andExpect(jsonPath("$.objetivo").value("RECEPCION"))
                .andExpect(jsonPath("$.nivel").value("INTERMEDIO"))
                .andExpect(jsonPath("$.descripcion").doesNotExist())
                .andExpect(jsonPath("$.duracionMinutos").value(15))
                .andExpect(jsonPath("$.etiquetas", contains("saque flotado", "en W")))
                .andExpect(jsonPath("$.cantidadJugadoras").value(0))
                .andExpect(jsonPath("$.materiales", empty()))
                .andExpect(jsonPath("$.dibujo.version").value(1))
                .andExpect(jsonPath("$.dibujo.elementos", empty()))
                .andExpect(jsonPath("$.dibujo.pasos", hasSize(1)))
                .andExpect(jsonPath("$.dibujo.pasos[0].posiciones").isMap());
        int id = leer(resultado, "$.id");
        int version = leer(resultado, "$.version");

        Ejercicio guardado = ejercicios.findById(id).orElseThrow();
        assertThat(guardado.getUsuario().getId()).isEqualTo(coach.getId());
        mvc.perform(get("/api/ejercicios/" + id).with(conCredenciales(coach)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(version))
                .andExpect(jsonPath("$.dibujo.pasos", hasSize(1)));
        mvc.perform(get("/api/ejercicios").with(conCredenciales(coach)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(id))
                .andExpect(jsonPath("$[0].dibujo").doesNotExist())
                .andExpect(jsonPath("$[0].miniatura.version").value(1))
                .andExpect(jsonPath("$[0].miniatura.elementos", empty()))
                .andExpect(jsonPath("$[0].miniatura.pasos", hasSize(1)))
                .andExpect(jsonPath("$[0].miniatura.pasos[0].posiciones").isMap());
    }

    @Test
    void alGuardarCalculaJugadorasSinLaCoachYMaterialesSinRepetir() throws Exception {
        Usuario coach = usuario("coach-calculo@test", Rol.COACH);

        int id = leer(crear(coach, conDibujo(datos("Con dibujo"), DIBUJO))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.cantidadJugadoras").value(2))
                .andExpect(jsonPath("$.materiales", contains("pelota", "cono", "varilla")))
                .andExpect(jsonPath("$.dibujo.elementos", hasSize(9)))
                .andExpect(jsonPath("$.dibujo.pasos[1].posiciones.p1.recorrido").value("pase")),
                "$.id");

        mvc.perform(get("/api/ejercicios").with(conCredenciales(coach)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id").value(id))
                .andExpect(jsonPath("$[0].cantidadJugadoras").value(2))
                .andExpect(jsonPath("$[0].materiales", contains("pelota", "cono", "varilla")))
                .andExpect(jsonPath("$[0].dibujo").doesNotExist())
                .andExpect(jsonPath("$[0].miniatura.version").value(1))
                .andExpect(jsonPath("$[0].miniatura.elementos[*].id", contains("j1", "p1")))
                .andExpect(jsonPath("$[0].miniatura.pasos", hasSize(2)))
                .andExpect(jsonPath("$[0].miniatura.pasos[0].duracionMs").doesNotExist())
                .andExpect(jsonPath("$[0].miniatura.pasos[0].posiciones.j1.x").value(6.0))
                .andExpect(jsonPath("$[0].miniatura.pasos[0].posiciones.p1.x").value(4.5))
                .andExpect(jsonPath("$[0].miniatura.pasos[1].posiciones.p1.recorrido").value("pase"))
                .andExpect(jsonPath("$[0].miniatura.pasos[1].posiciones.c1").doesNotExist());
    }

    @Test
    void laListaTraeSoloLosPropiosDelUltimoCambioAlMasViejo() throws Exception {
        Usuario coach = usuario("coach-lista-ej@test", Rol.COACH);
        Usuario otro = usuario("otro-lista-ej@test", Rol.COACH);
        int primero = idCreado(coach, datos("Primero"));
        int segundo = idCreado(coach, datos("Segundo"));
        idCreado(otro, datos("De otro"));

        mvc.perform(get("/api/ejercicios").with(conCredenciales(coach)))
                .andExpect(jsonPath("$[*].nombre", contains("Segundo", "Primero")));

        Map<String, Object> cambio = datos("Primero cambiado");
        cambio.put("version", leer(mvc.perform(get("/api/ejercicios/" + primero).with(conCredenciales(coach))),
                "$.version"));
        modificar(coach, primero, cambio).andExpect(status().isOk());

        mvc.perform(get("/api/ejercicios").with(conCredenciales(coach)))
                .andExpect(jsonPath("$[*].id", contains(primero, segundo)))
                .andExpect(jsonPath("$[*].nombre", contains("Primero cambiado", "Segundo")));
    }

    @Test
    void modificarCambiaLosDatosYSubeLaVersion() throws Exception {
        Usuario coach = usuario("coach-modificar@test", Rol.COACH);
        ResultActions creado = crear(coach, conDibujo(datos("Original"), DIBUJO));
        int id = leer(creado, "$.id");
        int version = leer(creado, "$.version");

        Map<String, Object> cambio = datos("Cambiado");
        cambio.put("objetivo", "ATAQUE");
        cambio.put("nivel", "AVANZADO");
        cambio.put("descripcion", "Ataque por zona 4.");
        cambio.put("etiquetas", List.of("ataque"));
        cambio.put("version", version);

        // Sin dibujo conserva el que había.
        ResultActions resultado = modificar(coach, id, cambio)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Cambiado"))
                .andExpect(jsonPath("$.objetivo").value("ATAQUE"))
                .andExpect(jsonPath("$.nivel").value("AVANZADO"))
                .andExpect(jsonPath("$.descripcion").value("Ataque por zona 4."))
                .andExpect(jsonPath("$.etiquetas", contains("ataque")))
                .andExpect(jsonPath("$.cantidadJugadoras").value(2))
                .andExpect(jsonPath("$.dibujo.elementos", hasSize(9)));
        int versionNueva = leer(resultado, "$.version");
        assertThat(versionNueva).isGreaterThan(version);
        mvc.perform(get("/api/ejercicios").with(conCredenciales(coach)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].miniatura.elementos[*].id", contains("j1", "p1")))
                .andExpect(jsonPath("$[0].miniatura.pasos", hasSize(2)));

        // Con dibujo, lo reemplaza y recalcula.
        cambio.put("version", versionNueva);
        conDibujo(cambio, """
                { "version": 1,
                  "elementos": [ { "id": "j1", "tipo": "jugadora" }, { "id": "a1", "tipo": "aroBasquet" },
                                 { "id": "t1", "tipo": "tape" }, { "id": "a2", "tipo": "aro" } ],
                  "pasos": [ { "posiciones": { "j1": { "x": 1, "y": 1 } } } ] }
                """);
        modificar(coach, id, cambio)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cantidadJugadoras").value(1))
                .andExpect(jsonPath("$.materiales", contains("aro", "aroBasquet", "tape")))
                .andExpect(jsonPath("$.dibujo.elementos", hasSize(4)));
        mvc.perform(get("/api/ejercicios/" + id).with(conCredenciales(coach)))
                .andExpect(jsonPath("$.nombre").value("Cambiado"))
                .andExpect(jsonPath("$.dibujo.elementos", hasSize(4)));
        mvc.perform(get("/api/ejercicios").with(conCredenciales(coach)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].dibujo").doesNotExist())
                .andExpect(jsonPath("$[0].miniatura.elementos[*].id", contains("j1")))
                .andExpect(jsonPath("$[0].miniatura.pasos", hasSize(1)));
    }

    @Test
    void unaVersionViejaDa409YNoCambiaNada() throws Exception {
        Usuario coach = usuario("coach-409@test", Rol.COACH);
        ResultActions creado = crear(coach, datos("Original"));
        int id = leer(creado, "$.id");
        int version = leer(creado, "$.version");
        Map<String, Object> primerGuardado = datos("Desde la PC");
        primerGuardado.put("version", version);
        modificar(coach, id, primerGuardado).andExpect(status().isOk());

        Map<String, Object> segundoGuardado = datos("Desde la tablet");
        segundoGuardado.put("version", version);
        modificar(coach, id, segundoGuardado)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").isString());

        mvc.perform(get("/api/ejercicios/" + id).with(conCredenciales(coach)))
                .andExpect(jsonPath("$.nombre").value("Desde la PC"));
    }

    @Test
    void modificarSinVersionDa400() throws Exception {
        Usuario coach = usuario("coach-sin-version@test", Rol.COACH);
        int id = idCreado(coach, datos("Original"));

        modificar(coach, id, datos("Sin versión")).andExpect(status().isBadRequest());

        mvc.perform(get("/api/ejercicios/" + id).with(conCredenciales(coach)))
                .andExpect(jsonPath("$.nombre").value("Original"));
    }

    @Test
    void duplicarCopiaTodoConOtroNombre() throws Exception {
        Usuario coach = usuario("coach-duplicar@test", Rol.COACH);
        Map<String, Object> datos = conDibujo(datos("Recepción"), DIBUJO);
        datos.put("descripcion", "Con dos receptoras.");
        datos.put("duracionMinutos", 20);
        datos.put("etiquetas", List.of("recepción"));
        int id = idCreado(coach, datos);

        ResultActions copia = mvc.perform(post("/api/ejercicios/" + id + "/duplicar").with(conCredenciales(coach)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nombre").value("Recepción (copy)"))
                .andExpect(jsonPath("$.objetivo").value("RECEPCION"))
                .andExpect(jsonPath("$.nivel").value("INTERMEDIO"))
                .andExpect(jsonPath("$.descripcion").value("Con dos receptoras."))
                .andExpect(jsonPath("$.duracionMinutos").value(20))
                .andExpect(jsonPath("$.etiquetas", contains("recepción")))
                .andExpect(jsonPath("$.cantidadJugadoras").value(2))
                .andExpect(jsonPath("$.materiales", contains("pelota", "cono", "varilla")))
                .andExpect(jsonPath("$.dibujo.elementos", hasSize(9)));
        int idCopia = leer(copia, "$.id");
        assertThat(idCopia).isNotEqualTo(id);

        String lista = mvc.perform(get("/api/ejercicios").with(conCredenciales(coach)))
                .andExpect(jsonPath("$[*].nombre", contains("Recepción (copy)", "Recepción")))
                .andReturn().getResponse().getContentAsString();
        assertThat((Object) JsonPath.read(lista, "$[0].miniatura"))
                .isEqualTo(JsonPath.read(lista, "$[1].miniatura"));
    }

    @Test
    void duplicarUnNombreLargoLoRecortaA100() throws Exception {
        Usuario coach = usuario("coach-duplicar-largo@test", Rol.COACH);
        int id = idCreado(coach, datos("a".repeat(100)));

        mvc.perform(post("/api/ejercicios/" + id + "/duplicar").with(conCredenciales(coach)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nombre").value("a".repeat(93) + " (copy)"));
    }

    @Test
    void borrarEsDefinitivo() throws Exception {
        Usuario coach = usuario("coach-borrar@test", Rol.COACH);
        int id = idCreado(coach, conDibujo(datos("Para borrar"), DIBUJO));

        mvc.perform(delete("/api/ejercicios/" + id).with(conCredenciales(coach)))
                .andExpect(status().isNoContent());

        assertThat(ejercicios.findById(id)).isEmpty();
        mvc.perform(get("/api/ejercicios/" + id).with(conCredenciales(coach)))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/ejercicios/" + id).with(conCredenciales(coach)))
                .andExpect(status().isNotFound());
    }

    // Los cinco endpoints que llevan el id del ejercicio.
    private List<MockHttpServletRequestBuilder> endpointsConId(int id) throws Exception {
        Map<String, Object> cambio = datos("Intruso");
        cambio.put("version", 0);
        return List.of(
                get("/api/ejercicios/" + id),
                put("/api/ejercicios/" + id).contentType(MediaType.APPLICATION_JSON)
                        .content(jsonMapper.writeValueAsString(cambio)),
                post("/api/ejercicios/" + id + "/duplicar"),
                delete("/api/ejercicios/" + id));
    }

    @Test
    void elEjercicioDeOtroUsuarioDa404EnTodosLosEndpoints() throws Exception {
        Usuario duena = usuario("duena@test", Rol.COACH);
        Usuario otro = usuario("otro-404@test", Rol.COACH);
        Usuario admin = usuario("admin-404@test", Rol.ADMIN);
        int id = idCreado(duena, datos("Ajeno"));
        long antes = ejercicios.count();

        for (Usuario intruso : List.of(otro, admin)) {
            for (MockHttpServletRequestBuilder endpoint : endpointsConId(id)) {
                mvc.perform(endpoint.with(conCredenciales(intruso))).andExpect(status().isNotFound());
            }
            mvc.perform(get("/api/ejercicios").with(conCredenciales(intruso)))
                    .andExpect(jsonPath("$", empty()));
        }

        assertThat(ejercicios.count()).isEqualTo(antes);
        mvc.perform(get("/api/ejercicios/" + id).with(conCredenciales(duena)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Ajeno"));
    }

    @Test
    void unEjercicioQueNoExisteDa404() throws Exception {
        Usuario coach = usuario("coach-no-existe@test", Rol.COACH);

        for (MockHttpServletRequestBuilder endpoint : endpointsConId(999_999)) {
            mvc.perform(endpoint.with(conCredenciales(coach))).andExpect(status().isNotFound());
        }
    }

    private static final List<String> DIBUJOS_INVALIDOS = List.of(
            "[]",
            "\"dibujo\"",
            "{ \"elementos\": [], \"pasos\": [{}] }",
            "{ \"version\": 2, \"elementos\": [], \"pasos\": [{}] }",
            "{ \"version\": \"1\", \"elementos\": [], \"pasos\": [{}] }",
            "{ \"version\": 1, \"pasos\": [{}] }",
            "{ \"version\": 1, \"elementos\": {}, \"pasos\": [{}] }",
            "{ \"version\": 1, \"elementos\": [{ \"tipo\": \"pelota\" }], \"pasos\": [{}] }",
            "{ \"version\": 1, \"elementos\": [{ \"id\": 7, \"tipo\": \"pelota\" }], \"pasos\": [{}] }",
            "{ \"version\": 1, \"elementos\": [{ \"id\": \"\", \"tipo\": \"pelota\" }], \"pasos\": [{}] }",
            "{ \"version\": 1, \"elementos\": [{ \"id\": \"a\", \"tipo\": \"pelota\" },"
                    + " { \"id\": \"a\", \"tipo\": \"cono\" }], \"pasos\": [{}] }",
            "{ \"version\": 1, \"elementos\": [{ \"id\": \"a\" }], \"pasos\": [{}] }",
            "{ \"version\": 1, \"elementos\": [{ \"id\": \"a\", \"tipo\": \"red\" }], \"pasos\": [{}] }",
            "{ \"version\": 1, \"elementos\": [] }",
            "{ \"version\": 1, \"elementos\": [], \"pasos\": [] }",
            "{ \"version\": 1, \"elementos\": [], \"pasos\": [3] }",
            "{ \"version\": 1, \"elementos\": [], \"pasos\": [{ \"posiciones\": [] }] }",
            "{ \"version\": 1, \"elementos\": [{ \"id\": \"a\", \"tipo\": \"pelota\" }],"
                    + " \"pasos\": [{ \"posiciones\": { \"b\": { \"x\": 1, \"y\": 1 } } }] }");

    // Pasa de 512 KB con el texto de un solo elemento.
    private static String dibujoGrande() {
        return "{ \"version\": 1, \"elementos\": [{ \"id\": \"t\", \"tipo\": \"texto\", \"texto\": \""
                + "x".repeat(512 * 1024) + "\" }], \"pasos\": [{}] }";
    }

    @Test
    void unDibujoInvalidoDa400AlCrearYAlModificar() throws Exception {
        Usuario coach = usuario("coach-dibujo-invalido@test", Rol.COACH);
        ResultActions creado = crear(coach, datos("Original"));
        int id = leer(creado, "$.id");
        int version = leer(creado, "$.version");
        long antes = ejercicios.count();
        List<String> dibujos = new ArrayList<>(DIBUJOS_INVALIDOS);
        dibujos.add(dibujoGrande());

        for (String dibujo : dibujos) {
            crear(coach, conDibujo(datos("Nuevo"), dibujo))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.detail").isString());
            Map<String, Object> cambio = conDibujo(datos("Cambiado"), dibujo);
            cambio.put("version", version);
            modificar(coach, id, cambio).andExpect(status().isBadRequest());
        }

        assertThat(ejercicios.count()).isEqualTo(antes);
        mvc.perform(get("/api/ejercicios/" + id).with(conCredenciales(coach)))
                .andExpect(jsonPath("$.nombre").value("Original"))
                .andExpect(jsonPath("$.version").value(version));
    }

    @Test
    void unDibujoJustoDe512KbSeAcepta() throws Exception {
        Usuario coach = usuario("coach-dibujo-limite@test", Rol.COACH);
        String base = jsonMapper.writeValueAsString(jsonMapper.readTree(
                "{\"version\":1,\"elementos\":[{\"id\":\"t\",\"tipo\":\"texto\",\"texto\":\"\"}],\"pasos\":[{}]}"));
        String dibujo = base.replace("\"texto\":\"\"",
                "\"texto\":\"" + "x".repeat(512 * 1024 - base.length()) + "\"");

        crear(coach, conDibujo(datos("Al límite"), dibujo)).andExpect(status().isCreated());
    }

    @Test
    void conDatosInvalidosDa400YNoCreaNada() throws Exception {
        Usuario coach = usuario("coach-datos-invalidos@test", Rol.COACH);
        long antes = ejercicios.count();
        List<Map<String, Object>> invalidos = new ArrayList<>();
        invalidos.add(datos("   "));
        invalidos.add(datos("n".repeat(101)));
        invalidos.add(conCampo("objetivo", "CALENTAMIENTO"));
        invalidos.add(conCampo("objetivo", null));
        invalidos.add(conCampo("nivel", "EXPERTO"));
        invalidos.add(conCampo("nivel", null));
        invalidos.add(conCampo("descripcion", "d".repeat(4001)));
        invalidos.add(conCampo("duracionMinutos", 0));
        invalidos.add(conCampo("duracionMinutos", 181));
        invalidos.add(conCampo("etiquetas", List.of("1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11")));
        invalidos.add(conCampo("etiquetas", List.of("e".repeat(31))));
        invalidos.add(conCampo("etiquetas", List.of("bien", "  ")));
        Map<String, Object> sinNombre = datos("x");
        sinNombre.remove("nombre");
        invalidos.add(sinNombre);

        for (Map<String, Object> datos : invalidos) {
            crear(coach, datos)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.detail").value("Please check the fields: some data is missing or invalid."));
        }
        mvc.perform(post("/api/ejercicios")
                .with(conCredenciales(coach))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{ \"nombre\": "))
                .andExpect(status().isBadRequest());

        assertThat(ejercicios.count()).isEqualTo(antes);
    }

    @Test
    void losLimitesDeLosDatosSeAceptan() throws Exception {
        Usuario coach = usuario("coach-limites@test", Rol.COACH);
        Map<String, Object> datos = datos("n".repeat(100));
        datos.put("descripcion", "d".repeat(4000));
        datos.put("duracionMinutos", 180);
        datos.put("etiquetas", List.of("1", "2", "3", "4", "5", "6", "7", "8", "9", "e".repeat(30)));

        crear(coach, datos).andExpect(status().isCreated());
        datos.put("duracionMinutos", 1);
        crear(coach, datos).andExpect(status().isCreated());
    }

    private Map<String, Object> conCampo(String campo, Object valor) {
        Map<String, Object> datos = datos("Ejercicio");
        datos.put(campo, valor);
        return datos;
    }

    private List<MockHttpServletRequestBuilder> todosLosEndpoints() throws Exception {
        List<MockHttpServletRequestBuilder> endpoints = new ArrayList<>(endpointsConId(1));
        endpoints.add(get("/api/ejercicios"));
        endpoints.add(post("/api/ejercicios").contentType(MediaType.APPLICATION_JSON)
                .content(jsonMapper.writeValueAsString(datos("Nuevo"))));
        return endpoints;
    }

    @Test
    void conLaPasswordPendienteTodosDan403() throws Exception {
        Usuario coach = usuario("coach-pendiente-ej@test", Rol.COACH);
        coach.setDebeCambiarPassword(true);

        for (MockHttpServletRequestBuilder endpoint : todosLosEndpoints()) {
            mvc.perform(endpoint.with(conCredenciales(coach))).andExpect(status().isForbidden());
        }
    }

    @Test
    void sinTokenTodosDan401() throws Exception {
        for (MockHttpServletRequestBuilder endpoint : todosLosEndpoints()) {
            mvc.perform(endpoint).andExpect(status().isUnauthorized());
        }
    }

    @Test
    void migracionV8CompletaMiniaturaDeEjerciciosExistentes() throws Exception {
        String esquema = "test_v8_migracion";
        List<String> dibujos = List.of(
                """
                {
                  "version": 1,
                  "elementos": [
                    { "id": "j1", "tipo": "jugadora", "puesto": "armadora" },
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
                        "p1": { "x": 4.5, "y": 2.0 },
                        "c1": { "x": 1.0, "y": 5.0 },
                        "o1": { "x": 3.0, "y": 3.0, "visible": false }
                      }
                    },
                    {
                      "duracionMs": 1200,
                      "posiciones": {
                        "p1": { "x": 6.0, "y": 8.0, "recorrido": "pase", "curva": { "x": 5.5, "y": 5.0 } },
                        "c1": { "x": 9.0, "y": 9.0, "visible": false },
                        "j1": { "x": 6.0, "y": 8 },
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
                """,
                """
                {
                  "version": 1,
                  "elementos": [{ "id": "j1", "tipo": "jugadora", "puesto": "libero" }],
                  "pasos": [{ "posiciones": { "j1": { "x": 4.5, "y": 12.0 } } }]
                }
                """,
                """
                {
                  "version": 1,
                  "elementos": [
                    { "id": "j1", "tipo": "jugadora", "puesto": "punta" },
                    { "id": "c1", "tipo": "cono" }
                  ],
                  "pasos": [
                    { "posiciones": { "j1": { "x": 2, "y": 3.0 }, "c1": { "x": 1, "y": 1 } } },
                    { "posiciones": { "j1": { "x": 2.0, "y": 3 }, "c1": { "visible": false } } }
                  ]
                }
                """,
                """
                {
                  "version": 1,
                  "elementos": [{ "id": "p1", "tipo": "pelota" }],
                  "pasos": [{}]
                }
                """);

        try {
            Flyway.configure()
                    .dataSource(dataSource)
                    .schemas(esquema)
                    .createSchemas(true)
                    .target("7")
                    .load()
                    .migrate();

            List<Integer> ids = new ArrayList<>();
            try (Connection conn = dataSource.getConnection()) {
                int usuarioId;
                try (PreparedStatement ps = conn.prepareStatement("""
                        INSERT INTO test_v8_migracion.usuario (nombre, email, password_hash, rol, activo)
                        VALUES ('Migracion', 'migracion@test', 'hash', 'COACH', true)
                        RETURNING id
                        """);
                        ResultSet rs = ps.executeQuery()) {
                    rs.next();
                    usuarioId = rs.getInt(1);
                }

                try (PreparedStatement ps = conn.prepareStatement("""
                        INSERT INTO test_v8_migracion.ejercicio (
                            usuario_id, nombre, objetivo, nivel, etiquetas, dibujo,
                            cantidad_jugadoras, materiales, version, creado_en, actualizado_en
                        ) VALUES (?, ?, 'RECEPCION', 'INTERMEDIO', ARRAY[]::varchar[], ?::jsonb, 0,
                                  ARRAY[]::varchar[], 0, now(), now())
                        RETURNING id
                        """)) {
                    for (int i = 0; i < dibujos.size(); i++) {
                        ps.setInt(1, usuarioId);
                        ps.setString(2, "Ejercicio " + i);
                        ps.setString(3, dibujos.get(i));
                        try (ResultSet rs = ps.executeQuery()) {
                            rs.next();
                            ids.add(rs.getInt(1));
                        }
                    }
                }
            }

            Flyway.configure()
                    .dataSource(dataSource)
                    .schemas(esquema)
                    .target("8")
                    .load()
                    .migrate();

            try (Connection conn = dataSource.getConnection();
                    PreparedStatement ps = conn.prepareStatement(
                            "SELECT miniatura::text FROM test_v8_migracion.ejercicio WHERE id = ?")) {
                for (int i = 0; i < dibujos.size(); i++) {
                    ps.setInt(1, ids.get(i));
                    try (ResultSet rs = ps.executeQuery()) {
                        assertThat(rs.next()).isTrue();
                        String migrada = rs.getString(1);
                        String esperada = controlDibujo.controlar(jsonMapper.readTree(dibujos.get(i))).miniatura();
                        assertThat(jsonMapper.readTree(migrada)).isEqualTo(jsonMapper.readTree(esperada));
                    }
                }
            }
        } finally {
            try (Connection conn = dataSource.getConnection();
                    Statement st = conn.createStatement()) {
                st.execute("DROP SCHEMA IF EXISTS " + esquema + " CASCADE");
            }
        }
    }
}
