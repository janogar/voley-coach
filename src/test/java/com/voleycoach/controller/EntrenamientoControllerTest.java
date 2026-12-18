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

import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.jayway.jsonpath.JsonPath;
import com.voleycoach.model.Rol;
import com.voleycoach.model.Usuario;
import com.voleycoach.support.ApiTest;

import jakarta.persistence.EntityManager;
import tools.jackson.databind.json.JsonMapper;

// Los endpoints de /api/entrenamientos: datos, bloques (con su copia del
// ejercicio), versión (409), duplicar, cancelar, borrar y que cada uno vea
// solo los suyos.
class EntrenamientoControllerTest extends ApiTest {

    private static final String DATOS_INVALIDOS = "Revisá los datos: falta alguno o no es válido.";

    private static final String DIBUJO = """
            {
              "version": 1,
              "elementos": [
                { "id": "j1", "tipo": "jugadora", "puesto": "armadora" },
                { "id": "p1", "tipo": "pelota" }
              ],
              "pasos": [
                { "duracionMs": 1500, "posiciones": { "j1": { "x": 6.0, "y": 8.0 }, "p1": { "x": 4.5, "y": 2.0 } } }
              ]
            }
            """;

    @Autowired
    JsonMapper jsonMapper;

    @Autowired
    EntityManager entityManager;

    @Autowired
    JdbcTemplate jdbc;

    // Vacía el contexto de JPA, que el test comparte con los pedidos: así cada
    // uno lee lo que quedó en la base.
    private ResultActions pedir(Usuario usuario, MockHttpServletRequestBuilder endpoint) throws Exception {
        entityManager.flush();
        entityManager.clear();
        return mvc.perform(endpoint.with(conCredenciales(usuario)));
    }

    private MockHttpServletRequestBuilder conCuerpo(MockHttpServletRequestBuilder endpoint, Object cuerpo) {
        return endpoint.contentType(MediaType.APPLICATION_JSON).content(jsonMapper.writeValueAsString(cuerpo));
    }

    private static <T> T leer(ResultActions resultado, String ruta) throws Exception {
        return JsonPath.read(resultado.andReturn().getResponse().getContentAsString(), ruta);
    }

    private static String ruta(int id) {
        return "/api/entrenamientos/" + id;
    }

    private static String rutaBloque(int id, int bloqueId) {
        return ruta(id) + "/bloques/" + bloqueId + "/actualizar";
    }

    private int equipoCreado(Usuario usuario, String nombre) throws Exception {
        return leer(pedir(usuario, conCuerpo(post("/api/equipos"), Map.of("nombre", nombre)))
                .andExpect(status().isCreated()), "$.id");
    }

    private int ejercicioCreado(Usuario usuario, String nombre, Integer duracion) throws Exception {
        Map<String, Object> datos = new LinkedHashMap<>();
        datos.put("nombre", nombre);
        datos.put("objetivo", "RECEPCION");
        datos.put("nivel", "INTERMEDIO");
        datos.put("duracionMinutos", duracion);
        datos.put("dibujo", jsonMapper.readTree(DIBUJO));
        return leer(pedir(usuario, conCuerpo(post("/api/ejercicios"), datos)).andExpect(status().isCreated()), "$.id");
    }

    private static Map<String, Object> datosNuevo(int equipoId, String fecha) {
        Map<String, Object> datos = new LinkedHashMap<>();
        datos.put("equipoId", equipoId);
        datos.put("fecha", fecha);
        return datos;
    }

    private int creado(Usuario usuario, Map<String, Object> datos) throws Exception {
        return leer(pedir(usuario, conCuerpo(post("/api/entrenamientos"), datos)).andExpect(status().isCreated()), "$.id");
    }

    private int creado(Usuario usuario, int equipoId, String fecha) throws Exception {
        return creado(usuario, datosNuevo(equipoId, fecha));
    }

    private int versionDe(Usuario usuario, int id) throws Exception {
        return leer(pedir(usuario, get(ruta(id))).andExpect(status().isOk()), "$.version");
    }

    private List<Integer> idsDeBloques(Usuario usuario, int id) throws Exception {
        return leer(pedir(usuario, get(ruta(id))).andExpect(status().isOk()), "$.bloques[*].id");
    }

    private static Map<String, Object> libre(String titulo, Integer duracion, String notas) {
        Map<String, Object> bloque = new LinkedHashMap<>();
        bloque.put("titulo", titulo);
        bloque.put("duracionMinutos", duracion);
        bloque.put("notas", notas);
        return bloque;
    }

    private static Map<String, Object> deEjercicio(int ejercicioId, Integer duracion) {
        Map<String, Object> bloque = new LinkedHashMap<>();
        bloque.put("ejercicioId", ejercicioId);
        bloque.put("duracionMinutos", duracion);
        return bloque;
    }

    private static Map<String, Object> existente(int id, Integer duracion, String notas) {
        Map<String, Object> bloque = new LinkedHashMap<>();
        bloque.put("id", id);
        bloque.put("duracionMinutos", duracion);
        bloque.put("notas", notas);
        return bloque;
    }

    // Un bloque libre que ya existía: además lleva el título, que es obligatorio.
    private static Map<String, Object> existenteLibre(int id, String titulo, Integer duracion, String notas) {
        Map<String, Object> bloque = existente(id, duracion, notas);
        bloque.put("titulo", titulo);
        return bloque;
    }

    private static Map<String, Object> cambio(int version, Object... bloques) {
        Map<String, Object> cambio = new LinkedHashMap<>();
        cambio.put("fecha", "2026-03-10");
        cambio.put("bloques", Arrays.asList(bloques));
        cambio.put("version", version);
        return cambio;
    }

    private ResultActions guardarCambio(Usuario usuario, int id, Map<String, Object> cambio) throws Exception {
        return pedir(usuario, conCuerpo(put(ruta(id)), cambio));
    }

    private ResultActions guardar(Usuario usuario, int id, Object... bloques) throws Exception {
        return guardarCambio(usuario, id, cambio(versionDe(usuario, id), bloques));
    }

    private long bloquesEnLaBase(int entrenamientoId) {
        entityManager.flush();
        return jdbc.queryForObject("SELECT COUNT(*) FROM bloque WHERE entrenamiento_id = ?", Long.class, entrenamientoId);
    }

    @Test
    void crearGuardaPlanificadoSinBloquesConLaHoraYLosTextosRecortados() throws Exception {
        Usuario coach = usuario("coach-crear-ent@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        Map<String, Object> datos = datosNuevo(equipo, "2026-03-10");
        datos.put("hora", "18:30:45");
        datos.put("objetivo", "  Recepción y saque  ");

        ResultActions creado = pedir(coach, conCuerpo(post("/api/entrenamientos"), datos))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.equipoId").value(equipo))
                .andExpect(jsonPath("$.equipoNombre").value("Sub 16"))
                .andExpect(jsonPath("$.fecha").value("2026-03-10"))
                .andExpect(jsonPath("$.hora").value("18:30"))
                .andExpect(jsonPath("$.objetivo").value("Recepción y saque"))
                .andExpect(jsonPath("$.estado").value("PLANIFICADO"))
                .andExpect(jsonPath("$.bloques", empty()));
        int id = leer(creado, "$.id");
        String creadoEn = leer(creado, "$.creadoEn");

        pedir(coach, get(ruta(id)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hora").value("18:30"))
                .andExpect(jsonPath("$.objetivo").value("Recepción y saque"))
                .andExpect(jsonPath("$.estado").value("PLANIFICADO"))
                .andExpect(jsonPath("$.creadoEn").value(creadoEn))
                .andExpect(jsonPath("$.bloques", empty()));
    }

    @Test
    void laHoraYElObjetivoSonOpcionalesYPuedeHaberVariosElMismoDia() throws Exception {
        Usuario coach = usuario("coach-varios-ent@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        Map<String, Object> enBlanco = datosNuevo(equipo, "2026-03-10");
        enBlanco.put("objetivo", "   ");

        int primero = creado(coach, enBlanco);
        int segundo = creado(coach, equipo, "2026-03-10");

        assertThat(primero).isNotEqualTo(segundo);
        pedir(coach, get(ruta(primero)))
                .andExpect(jsonPath("$.hora").isEmpty())
                .andExpect(jsonPath("$.objetivo").isEmpty());
        pedir(coach, get("/api/entrenamientos?desde=2026-03-10&hasta=2026-03-10"))
                .andExpect(jsonPath("$", hasSize(2)));
    }

    @Test
    void laListaTraeElRangoInclusivoConCanceladosOrdenadaYSinBloques() throws Exception {
        Usuario coach = usuario("coach-lista-ent@test", Rol.COACH);
        Usuario otro = usuario("otro-lista-ent@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int ajeno = equipoCreado(otro, "De otro");
        creado(coach, equipo, "2026-02-28");
        creado(coach, equipo, "2026-04-01");
        creado(otro, ajeno, "2026-03-15");
        Map<String, Object> tarde = datosNuevo(equipo, "2026-03-10");
        tarde.put("hora", "19:00");
        Map<String, Object> temprano = datosNuevo(equipo, "2026-03-10");
        temprano.put("hora", "08:15");
        int sinHora = creado(coach, equipo, "2026-03-10");
        int deTarde = creado(coach, tarde);
        int deManana = creado(coach, temprano);
        int primero = creado(coach, equipo, "2026-03-01");
        int ultimo = creado(coach, equipo, "2026-03-31");
        int cancelado = creado(coach, equipo, "2026-03-20");
        pedir(coach, post(ruta(cancelado) + "/cancelar")).andExpect(status().isOk());
        guardar(coach, sinHora, libre("Calentamiento", 10, null)).andExpect(status().isOk());

        pedir(coach, get("/api/entrenamientos?desde=2026-03-01&hasta=2026-03-31"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id", contains(primero, deManana, deTarde, sinHora, cancelado, ultimo)))
                .andExpect(jsonPath("$[4].estado").value("CANCELADO"))
                .andExpect(jsonPath("$[0].equipoNombre").value("Sub 16"))
                .andExpect(jsonPath("$[0].version").value(0))
                .andExpect(jsonPath("$[3].bloques").doesNotExist());
        pedir(otro, get("/api/entrenamientos?desde=2026-03-01&hasta=2026-03-31"))
                .andExpect(jsonPath("$", hasSize(1)));
        pedir(coach, get("/api/entrenamientos?desde=2026-03-01")).andExpect(status().isBadRequest());
    }

    @Test
    void crearConDatosInvalidosDa400() throws Exception {
        Usuario coach = usuario("coach-invalidos-ent@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        Map<String, Object> sinEquipo = datosNuevo(equipo, "2026-03-10");
        sinEquipo.remove("equipoId");
        Map<String, Object> sinFecha = datosNuevo(equipo, "2026-03-10");
        sinFecha.remove("fecha");
        Map<String, Object> objetivoLargo = datosNuevo(equipo, "2026-03-10");
        objetivoLargo.put("objetivo", "o".repeat(501));

        for (Map<String, Object> datos : List.of(new LinkedHashMap<String, Object>(), sinEquipo, sinFecha, objetivoLargo)) {
            pedir(coach, conCuerpo(post("/api/entrenamientos"), datos))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.detail").value(DATOS_INVALIDOS));
        }

        pedir(coach, get("/api/entrenamientos?desde=2026-01-01&hasta=2026-12-31")).andExpect(jsonPath("$", empty()));
    }

    @Test
    void modificarConDatosInvalidosDa400YNoCambiaNada() throws Exception {
        Usuario coach = usuario("coach-put-invalido@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int id = creado(coach, equipo, "2026-03-10");
        guardar(coach, id, libre("Original", 10, "notas")).andExpect(status().isOk());
        int version = versionDe(coach, id);
        List<Integer> bloques = idsDeBloques(coach, id);

        Map<String, Object> sinFecha = cambio(version);
        sinFecha.remove("fecha");
        Map<String, Object> sinBloques = cambio(version);
        sinBloques.remove("bloques");
        Map<String, Object> sinVersion = cambio(version);
        sinVersion.remove("version");
        Map<String, Object> objetivoLargo = cambio(version);
        objetivoLargo.put("objetivo", "o".repeat(501));
        List<Map<String, Object>> invalidos = new ArrayList<>(List.of(
                new LinkedHashMap<String, Object>(), sinFecha, sinBloques, sinVersion, objetivoLargo,
                cambio(version, libre("x", 0, null)),
                cambio(version, libre("x", 181, null)),
                cambio(version, libre("x", 5, "n".repeat(4001))),
                cambio(version, libre("t".repeat(101), 5, null)),
                cambio(version, libre("   ", 5, null)),
                cambio(version, libre(null, 5, null)),
                cambio(version, libre("Bien", 5, null), null),
                cambio(version, existenteLibre(bloques.get(0), "Original", 5, null),
                        existenteLibre(bloques.get(0), "Original", 6, null))));

        for (Map<String, Object> cuerpo : invalidos) {
            pedir(coach, conCuerpo(put(ruta(id)), cuerpo)).andExpect(status().isBadRequest());
        }

        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.version").value(version))
                .andExpect(jsonPath("$.bloques", hasSize(1)))
                .andExpect(jsonPath("$.bloques[0].id").value(bloques.get(0)))
                .andExpect(jsonPath("$.bloques[0].titulo").value("Original"))
                .andExpect(jsonPath("$.bloques[0].duracionMinutos").value(10))
                .andExpect(jsonPath("$.bloques[0].notas").value("notas"));
    }

    @Test
    void modificarAgregaReordenaYBorraBloquesYConservaLosIdsYLaCopia() throws Exception {
        Usuario coach = usuario("coach-bloques@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int ejercicio = ejercicioCreado(coach, "Recepción en W", 15);
        int id = creado(coach, equipo, "2026-03-10");

        ResultActions inicial = guardar(coach, id,
                libre("  Calentamiento ", 10, " movilidad "),
                deEjercicio(ejercicio, null),
                libre("Charla", null, "   "),
                deEjercicio(ejercicio, 20))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bloques", hasSize(4)))
                .andExpect(jsonPath("$.bloques[*].titulo", contains("Calentamiento", "Recepción en W", "Charla", "Recepción en W")))
                .andExpect(jsonPath("$.bloques[*].tipo", contains("LIBRE", "EJERCICIO", "LIBRE", "EJERCICIO")))
                .andExpect(jsonPath("$.bloques[0].notas").value("movilidad"))
                .andExpect(jsonPath("$.bloques[0].ejercicio").isEmpty())
                .andExpect(jsonPath("$.bloques[0].ejercicioId").isEmpty())
                .andExpect(jsonPath("$.bloques[1].duracionMinutos").value(15))
                .andExpect(jsonPath("$.bloques[1].ejercicioId").value(ejercicio))
                .andExpect(jsonPath("$.bloques[1].ejercicio.nombre").value("Recepción en W"))
                .andExpect(jsonPath("$.bloques[1].ejercicio.dibujo.elementos", hasSize(2)))
                .andExpect(jsonPath("$.bloques[2].duracionMinutos").isEmpty())
                .andExpect(jsonPath("$.bloques[2].notas").isEmpty())
                .andExpect(jsonPath("$.bloques[3].duracionMinutos").value(20));
        List<Integer> ids = leer(inicial, "$.bloques[*].id");
        assertThat(bloquesEnLaBase(id)).isEqualTo(4);
        List<Integer> guardados = idsDeBloques(coach, id);
        assertThat(guardados).containsExactlyElementsOf(ids);

        // Reordena (el ejercicio primero, el libre al final), cambia datos y
        // borra los que faltan; el título que se manda de un bloque con
        // ejercicio se ignora.
        Map<String, Object> delEjercicio = existente(ids.get(1), 25, "con notas");
        delEjercicio.put("titulo", "Otro título");
        guardar(coach, id, delEjercicio, existenteLibre(ids.get(0), "Calentamiento", 12, null))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bloques[*].id", contains(ids.get(1), ids.get(0))))
                .andExpect(jsonPath("$.bloques[0].titulo").value("Recepción en W"))
                .andExpect(jsonPath("$.bloques[0].duracionMinutos").value(25))
                .andExpect(jsonPath("$.bloques[0].notas").value("con notas"))
                .andExpect(jsonPath("$.bloques[0].ejercicio.dibujo.elementos", hasSize(2)))
                .andExpect(jsonPath("$.bloques[1].titulo").value("Calentamiento"))
                .andExpect(jsonPath("$.bloques[1].duracionMinutos").value(12))
                .andExpect(jsonPath("$.bloques[1].notas").isEmpty());

        assertThat(bloquesEnLaBase(id)).isEqualTo(2);
        assertThat(idsDeBloques(coach, id)).containsExactly(ids.get(1), ids.get(0));

        // Un bloque libre existente también cambia de título; vaciar la lista
        // los borra a todos.
        Map<String, Object> retitulado = existenteLibre(ids.get(0), "  Activación ", 12, null);
        guardar(coach, id, retitulado).andExpect(jsonPath("$.bloques[0].titulo").value("Activación"));
        guardar(coach, id).andExpect(jsonPath("$.bloques", empty()));
        assertThat(bloquesEnLaBase(id)).isZero();
    }

    @Test
    void modificarCambiaLosDatosYSubeLaVersionAunqueSoloCambienLosBloquesSinCambiarElEquipo() throws Exception {
        Usuario coach = usuario("coach-version-ent@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int otroEquipo = equipoCreado(coach, "Sub 18");
        int id = creado(coach, equipo, "2026-03-10");
        Map<String, Object> primero = cambio(versionDe(coach, id), libre("Uno", 5, null));
        primero.put("hora", "17:45:30");
        primero.put("objetivo", " Saque ");
        primero.put("equipoId", otroEquipo);

        guardarCambio(coach, id, primero)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(1))
                .andExpect(jsonPath("$.fecha").value("2026-03-10"))
                .andExpect(jsonPath("$.hora").value("17:45"))
                .andExpect(jsonPath("$.objetivo").value("Saque"))
                .andExpect(jsonPath("$.equipoId").value(equipo));

        // Solo cambian los bloques: igual sube la versión y la fecha de cambio.
        String antes = leer(pedir(coach, get(ruta(id))), "$.actualizadoEn");
        Map<String, Object> segundo = cambio(1, existenteLibre(idsDeBloques(coach, id).get(0), "Uno", 6, null));
        segundo.put("hora", "17:45");
        segundo.put("objetivo", "Saque");
        guardarCambio(coach, id, segundo)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(2));
        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.version").value(2))
                .andExpect(jsonPath("$.equipoId").value(equipo))
                .andExpect(jsonPath("$.bloques[0].duracionMinutos").value(6));
        assertThat((String) leer(pedir(coach, get(ruta(id))), "$.actualizadoEn")).isNotEqualTo(antes);
    }

    @Test
    void conUnaVersionViejaDa409YNoPisaNada() throws Exception {
        Usuario coach = usuario("coach-409-ent@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int ejercicio = ejercicioCreado(coach, "Saque", 10);
        int id = creado(coach, equipo, "2026-03-10");
        guardar(coach, id, libre("Uno", 5, null), deEjercicio(ejercicio, null)).andExpect(status().isOk());
        int version = versionDe(coach, id);
        List<Integer> bloques = idsDeBloques(coach, id);
        Map<String, Object> viejo = cambio(version - 1, libre("Pisado", 5, null));
        viejo.put("fecha", "2026-12-24");

        guardarCambio(coach, id, viejo)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(
                        "Este entrenamiento se guardó desde otro lado. Recargalo para ver los últimos cambios."));
        pedir(coach, conCuerpo(post(rutaBloque(id, bloques.get(1))), Map.of("version", version - 1)))
                .andExpect(status().isConflict());

        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.version").value(version))
                .andExpect(jsonPath("$.fecha").value("2026-03-10"))
                .andExpect(jsonPath("$.bloques[*].id", contains(bloques.get(0), bloques.get(1))))
                .andExpect(jsonPath("$.bloques[0].titulo").value("Uno"));
    }

    @Test
    void laCopiaNoCambiaAlEditarNiAlBorrarElEjercicioYElEntrenamientoSigueGuardando() throws Exception {
        Usuario coach = usuario("coach-copia@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int ejercicio = ejercicioCreado(coach, "Original", 15);
        int id = creado(coach, equipo, "2026-03-10");
        guardar(coach, id, deEjercicio(ejercicio, null)).andExpect(status().isOk());
        int bloque = idsDeBloques(coach, id).get(0);

        Map<String, Object> editado = new LinkedHashMap<>();
        editado.put("nombre", "Editado");
        editado.put("objetivo", "SAQUE");
        editado.put("nivel", "AVANZADO");
        editado.put("version", 0);
        editado.put("dibujo", jsonMapper.readTree("""
                { "version": 1, "elementos": [], "pasos": [ { "duracionMs": 1000, "posiciones": {} } ] }
                """));
        pedir(coach, conCuerpo(put("/api/ejercicios/" + ejercicio), editado)).andExpect(status().isOk());

        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.bloques[0].titulo").value("Original"))
                .andExpect(jsonPath("$.bloques[0].ejercicio.nombre").value("Original"))
                .andExpect(jsonPath("$.bloques[0].ejercicio.dibujo.elementos", hasSize(2)));

        pedir(coach, delete("/api/ejercicios/" + ejercicio)).andExpect(status().isNoContent());

        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.bloques[0].titulo").value("Original"))
                .andExpect(jsonPath("$.bloques[0].ejercicioId").isEmpty())
                .andExpect(jsonPath("$.bloques[0].ejercicio.nombre").value("Original"))
                .andExpect(jsonPath("$.bloques[0].ejercicio.dibujo.elementos", hasSize(2)));

        guardar(coach, id, existente(bloque, 30, "sigue"), libre("Nuevo", 5, null))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bloques", hasSize(2)))
                .andExpect(jsonPath("$.bloques[0].duracionMinutos").value(30))
                .andExpect(jsonPath("$.bloques[0].ejercicioId").isEmpty())
                .andExpect(jsonPath("$.bloques[0].ejercicio.nombre").value("Original"));
    }

    @Test
    void actualizarDesdeLaBibliotecaTraeElEjercicioDeHoyYConservaDuracionYNotas() throws Exception {
        Usuario coach = usuario("coach-actualizar@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int ejercicio = ejercicioCreado(coach, "Original", 15);
        int id = creado(coach, equipo, "2026-03-10");
        Map<String, Object> pedido = deEjercicio(ejercicio, 40);
        pedido.put("notas", "mis notas");
        guardar(coach, id, pedido).andExpect(status().isOk());
        int bloque = idsDeBloques(coach, id).get(0);
        Map<String, Object> editado = new LinkedHashMap<>();
        editado.put("nombre", "Nuevo nombre");
        editado.put("objetivo", "SAQUE");
        editado.put("nivel", "AVANZADO");
        editado.put("version", 0);
        editado.put("dibujo", jsonMapper.readTree("""
                { "version": 1, "elementos": [ { "id": "c1", "tipo": "cono", "color": "naranja" } ],
                  "pasos": [ { "duracionMs": 1000, "posiciones": { "c1": { "x": 1.0, "y": 1.0 } } } ] }
                """));
        pedir(coach, conCuerpo(put("/api/ejercicios/" + ejercicio), editado)).andExpect(status().isOk());
        int version = versionDe(coach, id);

        pedir(coach, conCuerpo(post(rutaBloque(id, bloque)), Map.of("version", version)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(version + 1))
                .andExpect(jsonPath("$.bloques", hasSize(1)))
                .andExpect(jsonPath("$.bloques[0].id").value(bloque))
                .andExpect(jsonPath("$.bloques[0].titulo").value("Nuevo nombre"))
                .andExpect(jsonPath("$.bloques[0].duracionMinutos").value(40))
                .andExpect(jsonPath("$.bloques[0].notas").value("mis notas"))
                .andExpect(jsonPath("$.bloques[0].ejercicio.nombre").value("Nuevo nombre"))
                .andExpect(jsonPath("$.bloques[0].ejercicio.dibujo.elementos", hasSize(1)));
        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.version").value(version + 1))
                .andExpect(jsonPath("$.bloques[0].ejercicio.dibujo.elementos[0].tipo").value("cono"));
    }

    @Test
    void actualizarUnBloqueQueNoSePuedeActualizarDa400YUnoAjenoDa404() throws Exception {
        Usuario coach = usuario("coach-actualizar-400@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int ejercicio = ejercicioCreado(coach, "Borrable", 15);
        int id = creado(coach, equipo, "2026-03-10");
        int otro = creado(coach, equipo, "2026-03-11");
        guardar(coach, id, libre("Libre", 5, null), deEjercicio(ejercicio, null)).andExpect(status().isOk());
        guardar(coach, otro, libre("De otro", 5, null)).andExpect(status().isOk());
        List<Integer> bloques = idsDeBloques(coach, id);
        int deOtro = idsDeBloques(coach, otro).get(0);
        pedir(coach, delete("/api/ejercicios/" + ejercicio)).andExpect(status().isNoContent());
        int version = versionDe(coach, id);

        pedir(coach, conCuerpo(post(rutaBloque(id, bloques.get(0))), Map.of("version", version)))
                .andExpect(status().isBadRequest());
        pedir(coach, conCuerpo(post(rutaBloque(id, bloques.get(1))), Map.of("version", version)))
                .andExpect(status().isBadRequest());
        pedir(coach, conCuerpo(post(rutaBloque(id, deOtro)), Map.of("version", version)))
                .andExpect(status().isNotFound());
        pedir(coach, conCuerpo(post(rutaBloque(id, 999_999)), Map.of("version", version)))
                .andExpect(status().isNotFound());
        pedir(coach, conCuerpo(post(rutaBloque(id, bloques.get(1))), Map.of()))
                .andExpect(status().isBadRequest());

        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.version").value(version))
                .andExpect(jsonPath("$.bloques[1].ejercicio.nombre").value("Borrable"));
    }

    @Test
    void duplicarCopiaLosBloquesAlMismoEquipoOAOtroYDejaElOriginalIntacto() throws Exception {
        Usuario coach = usuario("coach-duplicar@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int otroEquipo = equipoCreado(coach, "Sub 18");
        int ejercicio = ejercicioCreado(coach, "Saque", 10);
        Map<String, Object> datos = datosNuevo(equipo, "2026-03-10");
        datos.put("hora", "18:30");
        datos.put("objetivo", "Saque");
        int id = creado(coach, datos);
        Map<String, Object> conDatos = cambio(0, libre("Calentamiento", 10, "notas"), deEjercicio(ejercicio, 20));
        conDatos.put("hora", "18:30");
        conDatos.put("objetivo", "Saque");
        guardarCambio(coach, id, conDatos).andExpect(status().isOk());
        pedir(coach, post(ruta(id) + "/cancelar")).andExpect(status().isOk());
        List<Integer> bloques = idsDeBloques(coach, id);
        int version = versionDe(coach, id);
        String copiaOriginal = leer(pedir(coach, get(ruta(id))), "$.bloques[1].ejercicio.nombre");

        for (int destino : List.of(equipo, otroEquipo)) {
            ResultActions duplicado = pedir(coach, conCuerpo(post(ruta(id) + "/duplicar"),
                    Map.of("fecha", "2026-04-02", "equipoId", destino)))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.equipoId").value(destino))
                    .andExpect(jsonPath("$.fecha").value("2026-04-02"))
                    .andExpect(jsonPath("$.hora").value("18:30"))
                    .andExpect(jsonPath("$.objetivo").value("Saque"))
                    .andExpect(jsonPath("$.estado").value("PLANIFICADO"))
                    .andExpect(jsonPath("$.version").value(0))
                    .andExpect(jsonPath("$.bloques[*].titulo", contains("Calentamiento", "Saque")))
                    .andExpect(jsonPath("$.bloques[0].duracionMinutos").value(10))
                    .andExpect(jsonPath("$.bloques[0].notas").value("notas"))
                    .andExpect(jsonPath("$.bloques[1].duracionMinutos").value(20))
                    .andExpect(jsonPath("$.bloques[1].ejercicioId").value(ejercicio))
                    .andExpect(jsonPath("$.bloques[1].ejercicio.nombre").value(copiaOriginal))
                    .andExpect(jsonPath("$.bloques[1].ejercicio.dibujo.elementos", hasSize(2)));
            List<Integer> ids = leer(duplicado, "$.bloques[*].id");
            assertThat(ids).doesNotContainAnyElementsOf(bloques);
            assertThat(bloquesEnLaBase(leer(duplicado, "$.id"))).isEqualTo(2);
        }

        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.version").value(version))
                .andExpect(jsonPath("$.estado").value("CANCELADO"))
                .andExpect(jsonPath("$.fecha").value("2026-03-10"))
                .andExpect(jsonPath("$.bloques[*].id", contains(bloques.get(0), bloques.get(1))));
    }

    @Test
    void cancelarYReactivarConservanLosBloquesYRepetirloNoCambiaLaVersion() throws Exception {
        Usuario coach = usuario("coach-cancelar@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int id = creado(coach, equipo, "2026-03-10");
        guardar(coach, id, libre("Uno", 5, null)).andExpect(status().isOk());
        int version = versionDe(coach, id);

        pedir(coach, post(ruta(id) + "/reactivar"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(version));
        pedir(coach, post(ruta(id) + "/cancelar"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("CANCELADO"))
                .andExpect(jsonPath("$.version").value(version + 1))
                .andExpect(jsonPath("$.bloques", hasSize(1)));
        pedir(coach, post(ruta(id) + "/cancelar"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(version + 1));
        pedir(coach, post(ruta(id) + "/reactivar"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("PLANIFICADO"))
                .andExpect(jsonPath("$.version").value(version + 2))
                .andExpect(jsonPath("$.bloques", hasSize(1)));
        pedir(coach, post(ruta(id) + "/reactivar"))
                .andExpect(jsonPath("$.version").value(version + 2));
    }

    @Test
    void borrarEsDefinitivoYBorraSusBloques() throws Exception {
        Usuario coach = usuario("coach-borrar-ent@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int id = creado(coach, equipo, "2026-03-10");
        int queda = creado(coach, equipo, "2026-03-11");
        guardar(coach, id, libre("Uno", 5, null), libre("Dos", 5, null)).andExpect(status().isOk());
        guardar(coach, queda, libre("Queda", 5, null)).andExpect(status().isOk());
        assertThat(bloquesEnLaBase(id)).isEqualTo(2);

        pedir(coach, delete(ruta(id))).andExpect(status().isNoContent());

        assertThat(bloquesEnLaBase(id)).isZero();
        assertThat(bloquesEnLaBase(queda)).isEqualTo(1);
        pedir(coach, get(ruta(id))).andExpect(status().isNotFound());
        pedir(coach, delete(ruta(id))).andExpect(status().isNotFound());
    }

    // Todos los que llevan el id de un entrenamiento y de un bloque.
    private List<MockHttpServletRequestBuilder> endpointsConId(int id, int bloqueId) {
        return List.of(
                get(ruta(id)),
                conCuerpo(put(ruta(id)), cambio(0, libre("Intruso", 5, null))),
                conCuerpo(post(rutaBloque(id, bloqueId)), Map.of("version", 0)),
                conCuerpo(post(ruta(id) + "/duplicar"), Map.of("fecha", "2026-05-01", "equipoId", 1)),
                post(ruta(id) + "/cancelar"),
                post(ruta(id) + "/reactivar"),
                delete(ruta(id)));
    }

    @Test
    void elEntrenamientoDeOtroUsuarioDa404EnTodosLosEndpoints() throws Exception {
        Usuario duena = usuario("duena-ent@test", Rol.COACH);
        Usuario otro = usuario("otro-404-ent@test", Rol.COACH);
        Usuario admin = usuario("admin-404-ent@test", Rol.ADMIN);
        int equipo = equipoCreado(duena, "Ajeno");
        int id = creado(duena, equipo, "2026-03-10");
        guardar(duena, id, libre("Uno", 5, null)).andExpect(status().isOk());
        int bloque = idsDeBloques(duena, id).get(0);
        int version = versionDe(duena, id);

        for (Usuario intruso : List.of(otro, admin)) {
            for (MockHttpServletRequestBuilder endpoint : endpointsConId(id, bloque)) {
                pedir(intruso, endpoint).andExpect(status().isNotFound());
            }
            pedir(intruso, get("/api/entrenamientos?desde=2026-01-01&hasta=2026-12-31"))
                    .andExpect(jsonPath("$", empty()));
        }

        pedir(duena, get(ruta(id)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(version))
                .andExpect(jsonPath("$.estado").value("PLANIFICADO"))
                .andExpect(jsonPath("$.bloques[0].titulo").value("Uno"));
    }

    @Test
    void unEntrenamientoQueNoExisteDa404() throws Exception {
        Usuario coach = usuario("coach-no-existe-ent@test", Rol.COACH);

        for (MockHttpServletRequestBuilder endpoint : endpointsConId(999_999, 999_999)) {
            pedir(coach, endpoint).andExpect(status().isNotFound());
        }
    }

    @Test
    void unEquipoUnEjercicioOUnBloqueAjenosDan404() throws Exception {
        Usuario coach = usuario("coach-ajenos-ent@test", Rol.COACH);
        Usuario otro = usuario("otro-ajenos-ent@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int equipoAjeno = equipoCreado(otro, "De otro");
        int ejercicioAjeno = ejercicioCreado(otro, "De otro", 10);
        int id = creado(coach, equipo, "2026-03-10");
        int otroEntrenamiento = creado(coach, equipo, "2026-03-11");
        guardar(coach, id, libre("Uno", 5, null)).andExpect(status().isOk());
        guardar(coach, otroEntrenamiento, libre("Ajeno", 5, null)).andExpect(status().isOk());
        int bloqueDeOtro = idsDeBloques(coach, otroEntrenamiento).get(0);
        int version = versionDe(coach, id);
        List<Integer> bloques = idsDeBloques(coach, id);

        pedir(coach, conCuerpo(post("/api/entrenamientos"), datosNuevo(equipoAjeno, "2026-03-10")))
                .andExpect(status().isNotFound());
        pedir(coach, conCuerpo(post("/api/entrenamientos"), datosNuevo(999_999, "2026-03-10")))
                .andExpect(status().isNotFound());
        pedir(coach, conCuerpo(post(ruta(id) + "/duplicar"), Map.of("fecha", "2026-05-01", "equipoId", equipoAjeno)))
                .andExpect(status().isNotFound());
        guardarCambio(coach, id, cambio(version, libre("Nuevo", 5, null), deEjercicio(ejercicioAjeno, null)))
                .andExpect(status().isNotFound());
        guardarCambio(coach, id, cambio(version, libre("Nuevo", 5, null), existente(bloqueDeOtro, 5, null)))
                .andExpect(status().isNotFound());

        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.version").value(version))
                .andExpect(jsonPath("$.bloques[*].id", contains(bloques.get(0))))
                .andExpect(jsonPath("$.bloques[0].titulo").value("Uno"));
        pedir(coach, get(ruta(otroEntrenamiento))).andExpect(jsonPath("$.bloques[0].id").value(bloqueDeOtro));
        pedir(coach, get("/api/entrenamientos?desde=2026-01-01&hasta=2026-12-31")).andExpect(jsonPath("$", hasSize(2)));
    }

    private List<MockHttpServletRequestBuilder> todosLosEndpoints() {
        List<MockHttpServletRequestBuilder> endpoints = new ArrayList<>(endpointsConId(1, 1));
        endpoints.add(get("/api/entrenamientos?desde=2026-03-01&hasta=2026-03-31"));
        endpoints.add(conCuerpo(post("/api/entrenamientos"), datosNuevo(1, "2026-03-10")));
        return endpoints;
    }

    @Test
    void conLaPasswordPendienteTodosDan403() throws Exception {
        Usuario coach = usuario("coach-pendiente-ent@test", Rol.COACH);
        coach.setDebeCambiarPassword(true);

        for (MockHttpServletRequestBuilder endpoint : todosLosEndpoints()) {
            pedir(coach, endpoint).andExpect(status().isForbidden());
        }
    }

    @Test
    void sinTokenTodosDan401() throws Exception {
        for (MockHttpServletRequestBuilder endpoint : todosLosEndpoints()) {
            mvc.perform(endpoint).andExpect(status().isUnauthorized());
        }
    }
}
