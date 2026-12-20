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

    private static final String DATOS_INVALIDOS = "Please check the fields: some data is missing or invalid.";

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
                        "This practice was saved from another device. Reload it to see the latest changes."));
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

    // Tres jugadoras, un coach y una pelota: para asignar nombres reales.
    private static final String DIBUJO_CON_JUGADORAS = """
            {
              "version": 1,
              "elementos": [
                { "id": "j1", "tipo": "jugadora", "puesto": "armadora" },
                { "id": "j2", "tipo": "jugadora", "puesto": "central" },
                { "id": "j3", "tipo": "jugadora" },
                { "id": "c1", "tipo": "jugadora", "puesto": "coach" },
                { "id": "p1", "tipo": "pelota" }
              ],
              "pasos": [
                { "duracionMs": 1500, "posiciones": { "j1": { "x": 6.0, "y": 8.0 }, "p1": { "x": 4.5, "y": 2.0 } } }
              ]
            }
            """;

    private int ejercicioConJugadoras(Usuario usuario, String nombre) throws Exception {
        Map<String, Object> datos = new LinkedHashMap<>();
        datos.put("nombre", nombre);
        datos.put("objetivo", "RECEPCION");
        datos.put("nivel", "INTERMEDIO");
        datos.put("dibujo", jsonMapper.readTree(DIBUJO_CON_JUGADORAS));
        return leer(pedir(usuario, conCuerpo(post("/api/ejercicios"), datos)).andExpect(status().isCreated()), "$.id");
    }

    private int jugadoraCreada(Usuario usuario, int equipoId, String nombre) throws Exception {
        return leer(pedir(usuario, conCuerpo(post("/api/equipos/" + equipoId + "/jugadoras"), Map.of("nombre", nombre)))
                .andExpect(status().isCreated()), "$.id");
    }

    private void darDeBaja(Usuario usuario, int equipoId, int jugadoraId) throws Exception {
        pedir(usuario, post("/api/equipos/" + equipoId + "/jugadoras/" + jugadoraId + "/baja"))
                .andExpect(status().isOk());
    }

    private static Map<String, Object> asignacion(String elementoId, Integer jugadoraId) {
        Map<String, Object> asignacion = new LinkedHashMap<>();
        asignacion.put("elementoId", elementoId);
        asignacion.put("jugadoraId", jugadoraId);
        return asignacion;
    }

    @SafeVarargs
    private static Map<String, Object> conAsignaciones(Map<String, Object> bloque, Map<String, Object>... asignaciones) {
        bloque.put("asignaciones", Arrays.asList(asignaciones));
        return bloque;
    }

    private long asignacionesEnLaBase(int bloqueId) {
        entityManager.flush();
        return jdbc.queryForObject("SELECT COUNT(*) FROM asignacion WHERE bloque_id = ?", Long.class, bloqueId);
    }

    // Un entrenamiento con un bloque del ejercicio de tres jugadoras; devuelve
    // el id del entrenamiento y el del bloque.
    private int[] conUnBloqueDeJugadoras(Usuario coach, int equipo, String ejercicioNombre) throws Exception {
        int ejercicio = ejercicioConJugadoras(coach, ejercicioNombre);
        int id = creado(coach, equipo, "2026-03-10");
        guardar(coach, id, deEjercicio(ejercicio, 10)).andExpect(status().isOk());
        return new int[] {id, idsDeBloques(coach, id).get(0)};
    }

    @Test
    void asignarCambiarIntercambiarYQuitarJugadorasDeUnBloque() throws Exception {
        Usuario coach = usuario("coach-asignar@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int ana = jugadoraCreada(coach, equipo, "Ana");
        int bea = jugadoraCreada(coach, equipo, "Bea");
        int cris = jugadoraCreada(coach, equipo, "Cris");
        int[] ids = conUnBloqueDeJugadoras(coach, equipo, "Recepción");
        int id = ids[0];
        int bloque = ids[1];
        int version = versionDe(coach, id);

        guardar(coach, id, conAsignaciones(existente(bloque, 10, null),
                asignacion("j2", bea), asignacion("j1", ana)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(version + 1))
                .andExpect(jsonPath("$.bloques[0].asignaciones", hasSize(2)))
                .andExpect(jsonPath("$.bloques[0].asignaciones[0].elementoId").value("j1"))
                .andExpect(jsonPath("$.bloques[0].asignaciones[0].jugadoraId").value(ana))
                .andExpect(jsonPath("$.bloques[0].asignaciones[0].jugadoraNombre").value("Ana"))
                .andExpect(jsonPath("$.bloques[0].asignaciones[1].elementoId").value("j2"))
                .andExpect(jsonPath("$.bloques[0].asignaciones[1].jugadoraNombre").value("Bea"));
        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.version").value(version + 1))
                .andExpect(jsonPath("$.bloques[0].asignaciones[0].jugadoraId").value(ana))
                .andExpect(jsonPath("$.bloques[0].asignaciones[1].jugadoraId").value(bea));

        // Cambiar una por otra, quitar una y asignar un círculo nuevo.
        guardar(coach, id, conAsignaciones(existente(bloque, 10, null),
                asignacion("j1", cris), asignacion("j3", ana)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(version + 2))
                .andExpect(jsonPath("$.bloques[0].asignaciones[*].elementoId", contains("j1", "j3")))
                .andExpect(jsonPath("$.bloques[0].asignaciones[*].jugadoraNombre", contains("Cris", "Ana")));

        // Intercambiar dos jugadoras entre círculos.
        guardar(coach, id, conAsignaciones(existente(bloque, 10, null),
                asignacion("j1", ana), asignacion("j3", cris)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(version + 3));
        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.bloques[0].asignaciones[*].elementoId", contains("j1", "j3")))
                .andExpect(jsonPath("$.bloques[0].asignaciones[*].jugadoraNombre", contains("Ana", "Cris")));
        assertThat(asignacionesEnLaBase(bloque)).isEqualTo(2);

        // Quitar una.
        guardar(coach, id, conAsignaciones(existente(bloque, 10, null), asignacion("j3", cris)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(version + 4))
                .andExpect(jsonPath("$.bloques[0].asignaciones", hasSize(1)));
        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.bloques[0].asignaciones[0].elementoId").value("j3"))
                .andExpect(jsonPath("$.bloques[0].asignaciones[0].jugadoraNombre").value("Cris"));
    }

    @Test
    void sinLaListaSeConservanConListaVaciaSeQuitanYAlQuitarElBloqueSeBorranSusFilas() throws Exception {
        Usuario coach = usuario("coach-asignar-conservar@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int ana = jugadoraCreada(coach, equipo, "Ana");
        int[] ids = conUnBloqueDeJugadoras(coach, equipo, "Recepción");
        int id = ids[0];
        int bloque = ids[1];
        guardar(coach, id, conAsignaciones(existente(bloque, 10, null), asignacion("j1", ana)))
                .andExpect(status().isOk());

        guardar(coach, id, existente(bloque, 25, "nuevas notas"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bloques[0].duracionMinutos").value(25))
                .andExpect(jsonPath("$.bloques[0].asignaciones", hasSize(1)));
        pedir(coach, get(ruta(id))).andExpect(jsonPath("$.bloques[0].asignaciones[0].jugadoraNombre").value("Ana"));
        assertThat(asignacionesEnLaBase(bloque)).isEqualTo(1);

        guardar(coach, id, conAsignaciones(existente(bloque, 25, null)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bloques[0].asignaciones", empty()));
        assertThat(asignacionesEnLaBase(bloque)).isZero();

        guardar(coach, id, conAsignaciones(existente(bloque, 25, null), asignacion("j2", ana)))
                .andExpect(status().isOk());
        assertThat(asignacionesEnLaBase(bloque)).isEqualTo(1);
        guardar(coach, id, libre("Otro", 5, null)).andExpect(status().isOk());
        assertThat(asignacionesEnLaBase(bloque)).isZero();
        pedir(coach, get(ruta(id))).andExpect(jsonPath("$.bloques[0].asignaciones", empty()));
    }

    @Test
    void asignacionesInvalidasDan400o404YNoCambianNada() throws Exception {
        Usuario coach = usuario("coach-asignar-invalido@test", Rol.COACH);
        Usuario otro = usuario("otro-asignar-invalido@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int otroEquipo = equipoCreado(coach, "Sub 18");
        int ana = jugadoraCreada(coach, equipo, "Ana");
        int bea = jugadoraCreada(coach, equipo, "Bea");
        int deOtroEquipo = jugadoraCreada(coach, otroEquipo, "Del otro equipo");
        int deOtroUsuario = jugadoraCreada(otro, equipoCreado(otro, "Ajeno"), "De otro usuario");
        int ejercicio = ejercicioConJugadoras(coach, "Recepción");
        int id = creado(coach, equipo, "2026-03-10");
        guardar(coach, id, deEjercicio(ejercicio, 10), libre("Libre", 5, null)).andExpect(status().isOk());
        List<Integer> bloques = idsDeBloques(coach, id);
        guardar(coach, id, conAsignaciones(existente(bloques.get(0), 10, null), asignacion("j1", ana)),
                existenteLibre(bloques.get(1), "Libre", 5, null))
                .andExpect(status().isOk());
        int version = versionDe(coach, id);

        List<Map<String, Object>> en400 = new ArrayList<>();
        // Un elemento que no existe, la pelota y el coach no son jugadoras del dibujo.
        for (String elemento : List.of("zzz", "p1", "c1")) {
            en400.add(cambio(version, conAsignaciones(existente(bloques.get(0), 10, null), asignacion(elemento, bea)),
                    existenteLibre(bloques.get(1), "Libre", 5, null)));
        }
        en400.add(cambio(version, conAsignaciones(existente(bloques.get(0), 10, null),
                asignacion("j1", ana), asignacion("j1", bea)),
                existenteLibre(bloques.get(1), "Libre", 5, null)));
        en400.add(cambio(version, conAsignaciones(existente(bloques.get(0), 10, null),
                asignacion("j1", ana), asignacion("j2", ana)),
                existenteLibre(bloques.get(1), "Libre", 5, null)));
        en400.add(cambio(version, existente(bloques.get(0), 10, null),
                conAsignaciones(existenteLibre(bloques.get(1), "Libre", 5, null), asignacion("j1", bea))));
        en400.add(cambio(version, existente(bloques.get(0), 10, null),
                existenteLibre(bloques.get(1), "Libre", 5, null),
                conAsignaciones(libre("Nuevo libre", 5, null), asignacion("j1", bea))));
        en400.add(cambio(version, conAsignaciones(existente(bloques.get(0), 10, null), asignacion("  ", bea)),
                existenteLibre(bloques.get(1), "Libre", 5, null)));
        en400.add(cambio(version, conAsignaciones(existente(bloques.get(0), 10, null), asignacion("j2", null)),
                existenteLibre(bloques.get(1), "Libre", 5, null)));
        en400.add(cambio(version, conAsignaciones(existente(bloques.get(0), 10, null), asignacion("x".repeat(101), bea)),
                existenteLibre(bloques.get(1), "Libre", 5, null)));
        Map<String, Object> conNulo = existente(bloques.get(0), 10, null);
        conNulo.put("asignaciones", Arrays.asList(asignacion("j2", bea), null));
        en400.add(cambio(version, conNulo, existenteLibre(bloques.get(1), "Libre", 5, null)));
        // Un bloque nuevo de la biblioteca también controla el dibujo.
        en400.add(cambio(version, existente(bloques.get(0), 10, null), existenteLibre(bloques.get(1), "Libre", 5, null),
                conAsignaciones(deEjercicio(ejercicio, 10), asignacion("p1", bea))));
        for (Map<String, Object> cuerpo : en400) {
            pedir(coach, conCuerpo(put(ruta(id)), cuerpo)).andExpect(status().isBadRequest());
        }

        // Una jugadora de otro equipo, de otro usuario o que no existe: 404.
        for (int jugadora : List.of(deOtroEquipo, deOtroUsuario, 999_999)) {
            pedir(coach, conCuerpo(put(ruta(id)), cambio(version,
                    conAsignaciones(existente(bloques.get(0), 10, null), asignacion("j2", jugadora)),
                    existenteLibre(bloques.get(1), "Libre", 5, null))))
                    .andExpect(status().isNotFound());
        }

        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.version").value(version))
                .andExpect(jsonPath("$.bloques[0].asignaciones", hasSize(1)))
                .andExpect(jsonPath("$.bloques[0].asignaciones[0].elementoId").value("j1"))
                .andExpect(jsonPath("$.bloques[0].asignaciones[0].jugadoraId").value(ana))
                .andExpect(jsonPath("$.bloques[1].asignaciones", empty()));
        assertThat(asignacionesEnLaBase(bloques.get(0))).isEqualTo(1);
        assertThat(asignacionesEnLaBase(bloques.get(1))).isZero();
    }

    @Test
    void laMismaJugadoraPuedeEstarEnDosBloquesDistintos() throws Exception {
        Usuario coach = usuario("coach-asignar-dos-bloques@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int ana = jugadoraCreada(coach, equipo, "Ana");
        int ejercicio = ejercicioConJugadoras(coach, "Recepción");
        int id = creado(coach, equipo, "2026-03-10");

        guardar(coach, id,
                conAsignaciones(deEjercicio(ejercicio, 10), asignacion("j1", ana)),
                conAsignaciones(deEjercicio(ejercicio, 10), asignacion("j2", ana)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bloques[0].asignaciones[0].jugadoraNombre").value("Ana"))
                .andExpect(jsonPath("$.bloques[1].asignaciones[0].jugadoraNombre").value("Ana"));
        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.bloques[0].asignaciones[0].elementoId").value("j1"))
                .andExpect(jsonPath("$.bloques[1].asignaciones[0].elementoId").value("j2"));
    }

    @Test
    void unaJugadoraDadaDeBajaSeSigueViendoPeroNoSePuedeAsignarDeNuevo() throws Exception {
        Usuario coach = usuario("coach-asignar-baja@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int ana = jugadoraCreada(coach, equipo, "Ana");
        int[] ids = conUnBloqueDeJugadoras(coach, equipo, "Recepción");
        int id = ids[0];
        int bloque = ids[1];
        guardar(coach, id, conAsignaciones(existente(bloque, 10, null), asignacion("j1", ana)))
                .andExpect(status().isOk());
        darDeBaja(coach, equipo, ana);
        int version = versionDe(coach, id);

        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.bloques[0].asignaciones[0].jugadoraNombre").value("Ana"));
        // Lo que ya tenía se puede volver a guardar.
        guardar(coach, id, conAsignaciones(existente(bloque, 20, null), asignacion("j1", ana)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(version + 1))
                .andExpect(jsonPath("$.bloques[0].asignaciones[0].jugadoraId").value(ana));
        // Pasarla a otro círculo es asignarla de nuevo.
        guardar(coach, id, conAsignaciones(existente(bloque, 20, null), asignacion("j2", ana)))
                .andExpect(status().isBadRequest());
        // En un bloque nuevo también.
        int ejercicio = ejercicioConJugadoras(coach, "Otro");
        guardar(coach, id, existente(bloque, 20, null), conAsignaciones(deEjercicio(ejercicio, 10), asignacion("j1", ana)))
                .andExpect(status().isBadRequest());

        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.version").value(version + 1))
                .andExpect(jsonPath("$.bloques", hasSize(1)))
                .andExpect(jsonPath("$.bloques[0].asignaciones[0].elementoId").value("j1"))
                .andExpect(jsonPath("$.bloques[0].asignaciones[0].jugadoraNombre").value("Ana"));
    }

    @Test
    void actualizarDesdeLaBibliotecaConservaSoloLasAsignacionesDeElementosQueSiguenSiendoJugadoras() throws Exception {
        Usuario coach = usuario("coach-asignar-actualizar@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int ana = jugadoraCreada(coach, equipo, "Ana");
        int bea = jugadoraCreada(coach, equipo, "Bea");
        int cris = jugadoraCreada(coach, equipo, "Cris");
        int ejercicio = ejercicioConJugadoras(coach, "Recepción");
        int id = creado(coach, equipo, "2026-03-10");
        guardar(coach, id, deEjercicio(ejercicio, 10)).andExpect(status().isOk());
        int bloque = idsDeBloques(coach, id).get(0);
        guardar(coach, id, conAsignaciones(existente(bloque, 10, null),
                asignacion("j1", ana), asignacion("j2", bea), asignacion("j3", cris)))
                .andExpect(status().isOk());
        darDeBaja(coach, equipo, ana);
        // j1 sigue (y su jugadora está de baja), j2 se borra y j3 pasa a coach.
        Map<String, Object> editado = new LinkedHashMap<>();
        editado.put("nombre", "Recepción");
        editado.put("objetivo", "RECEPCION");
        editado.put("nivel", "INTERMEDIO");
        editado.put("version", 0);
        editado.put("dibujo", jsonMapper.readTree("""
                { "version": 1,
                  "elementos": [ { "id": "j1", "tipo": "jugadora" }, { "id": "j3", "tipo": "jugadora", "puesto": "coach" } ],
                  "pasos": [ { "duracionMs": 1000, "posiciones": { "j1": { "x": 1.0, "y": 1.0 } } } ] }
                """));
        pedir(coach, conCuerpo(put("/api/ejercicios/" + ejercicio), editado)).andExpect(status().isOk());
        int version = versionDe(coach, id);

        pedir(coach, conCuerpo(post(rutaBloque(id, bloque)), Map.of("version", version)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(version + 1))
                .andExpect(jsonPath("$.bloques[0].asignaciones", hasSize(1)))
                .andExpect(jsonPath("$.bloques[0].asignaciones[0].elementoId").value("j1"))
                .andExpect(jsonPath("$.bloques[0].asignaciones[0].jugadoraNombre").value("Ana"));
        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.bloques[0].asignaciones", hasSize(1)))
                .andExpect(jsonPath("$.bloques[0].asignaciones[0].jugadoraId").value(ana));
        assertThat(asignacionesEnLaBase(bloque)).isEqualTo(1);
    }

    @Test
    void duplicarConservaLasAsignacionesAlMismoEquipoYLasQuitaAOtroSinTocarElOriginal() throws Exception {
        Usuario coach = usuario("coach-asignar-duplicar@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int otroEquipo = equipoCreado(coach, "Sub 18");
        int ana = jugadoraCreada(coach, equipo, "Ana");
        int bea = jugadoraCreada(coach, equipo, "Bea");
        int[] ids = conUnBloqueDeJugadoras(coach, equipo, "Recepción");
        int id = ids[0];
        guardar(coach, id, conAsignaciones(existente(ids[1], 10, null), asignacion("j1", ana), asignacion("j2", bea)))
                .andExpect(status().isOk());
        darDeBaja(coach, equipo, bea);
        int version = versionDe(coach, id);

        ResultActions mismo = pedir(coach, conCuerpo(post(ruta(id) + "/duplicar"),
                Map.of("fecha", "2026-04-02", "equipoId", equipo)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.bloques[0].asignaciones[*].jugadoraNombre", contains("Ana", "Bea")));
        int copia = leer(mismo, "$.bloques[0].id");
        assertThat(copia).isNotEqualTo(ids[1]);
        assertThat(asignacionesEnLaBase(copia)).isEqualTo(2);

        ResultActions distinto = pedir(coach, conCuerpo(post(ruta(id) + "/duplicar"),
                Map.of("fecha", "2026-04-02", "equipoId", otroEquipo)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.bloques[0].asignaciones", empty()));
        assertThat(asignacionesEnLaBase(leer(distinto, "$.bloques[0].id"))).isZero();

        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.version").value(version))
                .andExpect(jsonPath("$.bloques[0].asignaciones[*].jugadoraNombre", contains("Ana", "Bea")));
        assertThat(asignacionesEnLaBase(ids[1])).isEqualTo(2);
    }

    @Test
    void conUnaVersionViejaDa409YLasAsignacionesNoCambian() throws Exception {
        Usuario coach = usuario("coach-asignar-409@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int ana = jugadoraCreada(coach, equipo, "Ana");
        int bea = jugadoraCreada(coach, equipo, "Bea");
        int[] ids = conUnBloqueDeJugadoras(coach, equipo, "Recepción");
        int id = ids[0];
        guardar(coach, id, conAsignaciones(existente(ids[1], 10, null), asignacion("j1", ana)))
                .andExpect(status().isOk());
        int version = versionDe(coach, id);

        guardarCambio(coach, id, cambio(version - 1,
                conAsignaciones(existente(ids[1], 10, null), asignacion("j1", bea))))
                .andExpect(status().isConflict());

        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.version").value(version))
                .andExpect(jsonPath("$.bloques[0].asignaciones[0].jugadoraNombre").value("Ana"));
    }

    private int jugadoraCreadaEn(Usuario usuario, int equipoId, String nombre) throws Exception {
        return leer(pedir(usuario, conCuerpo(post("/api/equipos/" + equipoId + "/jugadoras"), Map.of("nombre", nombre)))
                .andExpect(status().isCreated()), "$.id");
    }

    private ResultActions guardarRegistro(
            Usuario usuario, int entrenamientoId, boolean realizado, Integer version,
            List<Map<String, Object>> bloques, List<Map<String, Object>> jugadoras) throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("notaGeneral", "Buen entrenamiento");
        body.put("realizado", realizado);
        body.put("version", version);
        body.put("bloques", bloques);
        body.put("jugadoras", jugadoras);
        return pedir(usuario, conCuerpo(put(ruta(entrenamientoId) + "/registro"), body));
    }

    @Test
    void realizadoBloqueaElPlanHastaVolverAPlanificado() throws Exception {
        Usuario coach = usuario("coach-plan-bloqueado@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 18");
        int ejercicio = ejercicioCreado(coach, "Recepción", 15);
        int id = creado(coach, equipo, "2026-06-01");
        guardar(coach, id, deEjercicio(ejercicio, null)).andExpect(status().isOk());
        int bloque = leer(pedir(coach, get(ruta(id))), "$.bloques[0].id");

        guardarRegistro(coach, id, true, null,
                List.of(Map.of("bloqueId", bloque, "hecho", true, "minutosReales", 15)),
                List.of())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("REALIZADO"));
        int version = versionDe(coach, id);

        // PUT, actualizar bloque, cancelar y reactivar dan 409 sin cambiar nada.
        guardarCambio(coach, id, cambio(version, deEjercicio(ejercicio, null)))
                .andExpect(status().isConflict());
        pedir(coach, conCuerpo(post(rutaBloque(id, bloque)), Map.of("version", version)))
                .andExpect(status().isConflict());
        pedir(coach, post(ruta(id) + "/cancelar")).andExpect(status().isConflict());
        pedir(coach, post(ruta(id) + "/reactivar")).andExpect(status().isConflict());

        pedir(coach, get(ruta(id)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("REALIZADO"))
                .andExpect(jsonPath("$.version").value(version));

        // Al volver a planificado desde el registro, el plan vuelve a poder editarse.
        guardarRegistro(coach, id, false, 0,
                List.of(Map.of("bloqueId", bloque, "hecho", true, "minutosReales", 15)),
                List.of())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("PLANIFICADO"));

        guardar(coach, id, libre("Cambio", 10, null))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bloques[0].titulo").value("Cambio"));
    }

    @Test
    void duplicarUnRealizadoCopiaSoloElPlanSinElRegistro() throws Exception {
        Usuario coach = usuario("coach-dup-realizado@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 18");
        int ana = jugadoraCreadaEn(coach, equipo, "Ana");
        int id = creado(coach, equipo, "2026-06-02");
        guardar(coach, id, libre("Calor", 10, "Suave")).andExpect(status().isOk());
        int bloque = leer(pedir(coach, get(ruta(id))), "$.bloques[0].id");
        guardarRegistro(coach, id, true, null,
                List.of(Map.of("bloqueId", bloque, "hecho", false, "minutosReales", 12)),
                List.of(Map.of("jugadoraId", ana, "asistencia", "PRESENTE", "nota", "Muy bien")))
                .andExpect(status().isOk());

        int copiaId = leer(pedir(coach, conCuerpo(post(ruta(id) + "/duplicar"),
                Map.of("fecha", "2026-06-09", "equipoId", equipo)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.estado").value("PLANIFICADO"))
                .andExpect(jsonPath("$.bloques", hasSize(1))), "$.id");

        pedir(coach, get(ruta(copiaId) + "/registro"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("PLANIFICADO"))
                .andExpect(jsonPath("$.notaGeneral").isEmpty())
                .andExpect(jsonPath("$.version").isEmpty())
                .andExpect(jsonPath("$.bloques[0].hecho").value(true))
                .andExpect(jsonPath("$.bloques[0].minutosReales").isEmpty())
                .andExpect(jsonPath("$.jugadoras[0].asistencia").isEmpty())
                .andExpect(jsonPath("$.jugadoras[0].nota").isEmpty());
    }

    @Test
    void borrarUnRealizadoBorraTambienSuRegistroEnCascada() throws Exception {
        Usuario coach = usuario("coach-borrar-realizado@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 18");
        int ana = jugadoraCreadaEn(coach, equipo, "Ana");
        int id = creado(coach, equipo, "2026-06-03");
        guardar(coach, id, libre("Calor", 10, null)).andExpect(status().isOk());
        int bloque = leer(pedir(coach, get(ruta(id))), "$.bloques[0].id");
        guardarRegistro(coach, id, true, null,
                List.of(Map.of("bloqueId", bloque, "hecho", true, "minutosReales", 10)),
                List.of(Map.of("jugadoraId", ana, "asistencia", "PRESENTE", "nota", "Ok")))
                .andExpect(status().isOk());

        pedir(coach, delete(ruta(id))).andExpect(status().isNoContent());

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM registro WHERE entrenamiento_id = ?",
                Integer.class, id)).isZero();
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM registro_bloque WHERE bloque_id = ?",
                Integer.class, bloque)).isZero();
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM registro_jugadora WHERE jugadora_id = ?",
                Integer.class, ana)).isZero();
    }
}
