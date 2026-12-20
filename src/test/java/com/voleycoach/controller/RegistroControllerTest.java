package com.voleycoach.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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

// Los endpoints de /api/entrenamientos/{id}/registro: lectura sin registro
// previo, guardado, correcciones, estado REALIZADO/PLANIFICADO, conflictos 409,
// envío atrasado, validaciones 400 y aislamiento por usuario.
class RegistroControllerTest extends ApiTest {

    private static final String DATOS_INVALIDOS = "Please check the fields: some data is missing or invalid.";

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

    private static String rutaRegistro(int entrenamientoId) {
        return "/api/entrenamientos/" + entrenamientoId + "/registro";
    }

    private int equipoCreado(Usuario usuario, String nombre) throws Exception {
        return leer(pedir(usuario, conCuerpo(post("/api/equipos"), Map.of("nombre", nombre)))
                .andExpect(status().isCreated()), "$.id");
    }

    private int jugadoraCreada(Usuario usuario, int equipoId, String nombre, Integer numero, String puesto)
            throws Exception {
        Map<String, Object> datos = new LinkedHashMap<>();
        datos.put("nombre", nombre);
        datos.put("numero", numero);
        datos.put("puesto", puesto);
        return leer(pedir(usuario, conCuerpo(post("/api/equipos/" + equipoId + "/jugadoras"), datos))
                .andExpect(status().isCreated()), "$.id");
    }

    private int entrenamientoCreado(Usuario usuario, int equipoId, String fecha, String hora, String objetivo)
            throws Exception {
        Map<String, Object> datos = new LinkedHashMap<>();
        datos.put("equipoId", equipoId);
        datos.put("fecha", fecha);
        datos.put("hora", hora);
        datos.put("objetivo", objetivo);
        return leer(pedir(usuario, conCuerpo(post("/api/entrenamientos"), datos))
                .andExpect(status().isCreated()), "$.id");
    }

    private int[] agregarBloquesLibres(Usuario usuario, int entrenamientoId, String fecha, String... titulos)
            throws Exception {
        List<Map<String, Object>> bloques = java.util.Arrays.stream(titulos)
                .map(t -> {
                    Map<String, Object> b = new LinkedHashMap<>();
                    b.put("titulo", t);
                    b.put("duracionMinutos", 15);
                    return b;
                })
                .toList();
        ResultActions actual = pedir(usuario, get("/api/entrenamientos/" + entrenamientoId))
                .andExpect(status().isOk());
        int version = leer(actual, "$.version");
        Map<String, Object> cambio = new LinkedHashMap<>();
        cambio.put("fecha", fecha);
        cambio.put("hora", leer(actual, "$.hora"));
        cambio.put("objetivo", leer(actual, "$.objetivo"));
        cambio.put("version", version);
        cambio.put("bloques", bloques);
        ResultActions respuesta = pedir(usuario, conCuerpo(put("/api/entrenamientos/" + entrenamientoId), cambio))
                .andExpect(status().isOk());
        List<Integer> ids = leer(respuesta, "$.bloques[*].id");
        return ids.stream().mapToInt(Integer::intValue).toArray();
    }

    private static Map<String, Object> bloqueReq(int bloqueId, boolean hecho, Integer minutosReales) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("bloqueId", bloqueId);
        map.put("hecho", hecho);
        map.put("minutosReales", minutosReales);
        return map;
    }

    private static Map<String, Object> jugadoraReq(int jugadoraId, String asistencia, String nota) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("jugadoraId", jugadoraId);
        map.put("asistencia", asistencia);
        map.put("nota", nota);
        return map;
    }

    private static Map<String, Object> registroReq(
            String notaGeneral,
            boolean realizado,
            Integer version,
            List<Map<String, Object>> bloques,
            List<Map<String, Object>> jugadoras) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("notaGeneral", notaGeneral);
        map.put("realizado", realizado);
        map.put("version", version);
        map.put("bloques", bloques);
        map.put("jugadoras", jugadoras);
        return map;
    }

    private int versionEntrenamiento(Usuario usuario, int entrenamientoId) throws Exception {
        return leer(pedir(usuario, get("/api/entrenamientos/" + entrenamientoId))
                .andExpect(status().isOk()), "$.version");
    }

    private int filasEnRegistroJugadora(int entrenamientoId) {
        return jdbc.queryForObject("""
                SELECT COUNT(*) FROM registro_jugadora rj
                JOIN registro r ON r.id = rj.registro_id
                WHERE r.entrenamiento_id = ?
                """, Integer.class, entrenamientoId);
    }

    private int filasEnRegistroBloque(int entrenamientoId) {
        return jdbc.queryForObject("""
                SELECT COUNT(*) FROM registro_bloque rb
                JOIN registro r ON r.id = rb.registro_id
                WHERE r.entrenamiento_id = ?
                """, Integer.class, entrenamientoId);
    }

    @Test
    void leerUnRegistroQueTodaviaNoExisteDevuelveDatosDelPlanYJugadorasActivas() throws Exception {
        Usuario coach = usuario("coach-reg-vacio@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 18");
        int carla = jugadoraCreada(coach, equipo, "Carla", 9, "CENTRAL");
        int ana = jugadoraCreada(coach, equipo, "Ana", 4, "ARMADORA");
        int baja = jugadoraCreada(coach, equipo, "Bea", 7, "LIBERO");
        pedir(coach, post("/api/equipos/" + equipo + "/jugadoras/" + baja + "/baja")).andExpect(status().isOk());
        int id = entrenamientoCreado(coach, equipo, "2026-05-10", "18:30", "Saque y recepción");
        int[] bloques = agregarBloquesLibres(coach, id, "2026-05-10", "Entrada en calor", "Saques");

        pedir(coach, get(rutaRegistro(id)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.entrenamientoId").value(id))
                .andExpect(jsonPath("$.equipoId").value(equipo))
                .andExpect(jsonPath("$.equipoNombre").value("Sub 18"))
                .andExpect(jsonPath("$.fecha").value("2026-05-10"))
                .andExpect(jsonPath("$.hora").value("18:30"))
                .andExpect(jsonPath("$.objetivo").value("Saque y recepción"))
                .andExpect(jsonPath("$.estado").value("PLANIFICADO"))
                .andExpect(jsonPath("$.notaGeneral").value(nullValue()))
                .andExpect(jsonPath("$.version").value(nullValue()))
                .andExpect(jsonPath("$.creadoEn").value(nullValue()))
                .andExpect(jsonPath("$.actualizadoEn").value(nullValue()))
                .andExpect(jsonPath("$.bloques", hasSize(2)))
                .andExpect(jsonPath("$.bloques[*].bloqueId", contains(bloques[0], bloques[1])))
                .andExpect(jsonPath("$.bloques[*].titulo", contains("Entrada en calor", "Saques")))
                .andExpect(jsonPath("$.bloques[*].hecho", contains(true, true)))
                .andExpect(jsonPath("$.bloques[0].minutosReales").value(nullValue()))
                .andExpect(jsonPath("$.bloques[1].minutosReales").value(nullValue()))
                .andExpect(jsonPath("$.jugadoras", hasSize(2)))
                .andExpect(jsonPath("$.jugadoras[*].jugadoraId", contains(ana, carla)))
                .andExpect(jsonPath("$.jugadoras[*].nombre", contains("Ana", "Carla")))
                .andExpect(jsonPath("$.jugadoras[0].numero").value(4))
                .andExpect(jsonPath("$.jugadoras[0].puesto").value("ARMADORA"))
                .andExpect(jsonPath("$.jugadoras[0].activa").value(true))
                .andExpect(jsonPath("$.jugadoras[0].asistencia").value(nullValue()))
                .andExpect(jsonPath("$.jugadoras[0].nota").value(nullValue()));
    }

    @Test
    void guardarInicialRecortaTextosNoDejaFilaSinDatosYNoSubeVersionDelEntrenamiento() throws Exception {
        Usuario coach = usuario("coach-reg-guardar@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Primera");
        int ana = jugadoraCreada(coach, equipo, "Ana", 1, "ARMADORA");
        int bea = jugadoraCreada(coach, equipo, "Bea", 2, "PUNTA");
        int carla = jugadoraCreada(coach, equipo, "Carla", 3, "OPUESTA");
        int dana = jugadoraCreada(coach, equipo, "Dana", 4, "CENTRAL");
        int id = entrenamientoCreado(coach, equipo, "2026-05-12", "20:00", "Ataque");
        int[] bloques = agregarBloquesLibres(coach, id, "2026-05-12", "Calor", "Ataque");
        int versionPlan = versionEntrenamiento(coach, id);

        Map<String, Object> body = registroReq(
                "  Buen ritmo hoy  ",
                false,
                null,
                List.of(bloqueReq(bloques[0], true, 0), bloqueReq(bloques[1], false, 600)),
                List.of(
                        jugadoraReq(ana, "PRESENTE", "  Muy bien  "),
                        jugadoraReq(bea, "AUSENTE", "   "),
                        jugadoraReq(carla, "TARDE", null),
                        jugadoraReq(dana, null, "   ")));

        pedir(coach, conCuerpo(put(rutaRegistro(id)), body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("PLANIFICADO"))
                .andExpect(jsonPath("$.notaGeneral").value("Buen ritmo hoy"))
                .andExpect(jsonPath("$.version").value(0))
                .andExpect(jsonPath("$.creadoEn").isNotEmpty())
                .andExpect(jsonPath("$.actualizadoEn").isNotEmpty())
                .andExpect(jsonPath("$.bloques[0].hecho").value(true))
                .andExpect(jsonPath("$.bloques[0].minutosReales").value(0))
                .andExpect(jsonPath("$.bloques[1].hecho").value(false))
                .andExpect(jsonPath("$.bloques[1].minutosReales").value(600))
                .andExpect(jsonPath("$.jugadoras[0].asistencia").value("PRESENTE"))
                .andExpect(jsonPath("$.jugadoras[0].nota").value("Muy bien"))
                .andExpect(jsonPath("$.jugadoras[1].asistencia").value("AUSENTE"))
                .andExpect(jsonPath("$.jugadoras[1].nota").value(nullValue()))
                .andExpect(jsonPath("$.jugadoras[2].asistencia").value("TARDE"))
                .andExpect(jsonPath("$.jugadoras[2].nota").value(nullValue()))
                .andExpect(jsonPath("$.jugadoras[3].asistencia").value(nullValue()))
                .andExpect(jsonPath("$.jugadoras[3].nota").value(nullValue()));

        assertThat(versionEntrenamiento(coach, id)).isEqualTo(versionPlan);
        assertThat(filasEnRegistroJugadora(id)).isEqualTo(3);
        assertThat(filasEnRegistroBloque(id)).isEqualTo(2);

        // Nota general en blanco se guarda como null.
        pedir(coach, conCuerpo(put(rutaRegistro(id)), registroReq("   ", false, 0, List.of(), List.of())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(1))
                .andExpect(jsonPath("$.notaGeneral").value(nullValue()));
        assertThat(filasEnRegistroJugadora(id)).isZero();
    }

    @Test
    void versionSubeAunqueSoloCambienBloquesOJugadoras() throws Exception {
        Usuario coach = usuario("coach-reg-ver@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int ana = jugadoraCreada(coach, equipo, "Ana", null, null);
        int id = entrenamientoCreado(coach, equipo, "2026-05-14", null, null);
        int[] bloques = agregarBloquesLibres(coach, id, "2026-05-14", "Bloque 1");

        pedir(coach, conCuerpo(put(rutaRegistro(id)),
                registroReq("Nota", false, null, List.of(bloqueReq(bloques[0], true, 10)), List.of())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(0));

        // Solo cambia el bloque.
        pedir(coach, conCuerpo(put(rutaRegistro(id)),
                registroReq("Nota", false, 0, List.of(bloqueReq(bloques[0], false, 20)), List.of())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(1))
                .andExpect(jsonPath("$.bloques[0].hecho").value(false))
                .andExpect(jsonPath("$.bloques[0].minutosReales").value(20));

        // Solo cambia la jugadora.
        pedir(coach, conCuerpo(put(rutaRegistro(id)),
                registroReq("Nota", false, 1,
                        List.of(bloqueReq(bloques[0], false, 20)),
                        List.of(jugadoraReq(ana, "PRESENTE", "Llegó temprano")))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(2))
                .andExpect(jsonPath("$.jugadoras[0].asistencia").value("PRESENTE"))
                .andExpect(jsonPath("$.jugadoras[0].nota").value("Llegó temprano"));
        assertThat(filasEnRegistroJugadora(id)).isEqualTo(1);

        // Limpiar asistencia y nota borra la fila de registro_jugadora y sube versión.
        pedir(coach, conCuerpo(put(rutaRegistro(id)),
                registroReq("Nota", false, 2,
                        List.of(bloqueReq(bloques[0], false, 20)),
                        List.of(jugadoraReq(ana, null, null)))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(3))
                .andExpect(jsonPath("$.jugadoras[0].asistencia").value(nullValue()))
                .andExpect(jsonPath("$.jugadoras[0].nota").value(nullValue()));
        assertThat(filasEnRegistroJugadora(id)).isZero();
    }

    @Test
    void jugadoraDadaDeBajaSoloApareceSiTieneDatosEnElRegistro() throws Exception {
        Usuario coach = usuario("coach-reg-baja@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int ana = jugadoraCreada(coach, equipo, "Ana", 1, null);
        int bea = jugadoraCreada(coach, equipo, "Bea", 2, null);
        int carla = jugadoraCreada(coach, equipo, "Carla", 3, null);
        int id = entrenamientoCreado(coach, equipo, "2026-05-15", null, null);

        pedir(coach, conCuerpo(put(rutaRegistro(id)),
                registroReq(null, false, null, List.of(), List.of(jugadoraReq(bea, "PRESENTE", "Ok")))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(0));

        pedir(coach, post("/api/equipos/" + equipo + "/jugadoras/" + bea + "/baja")).andExpect(status().isOk());
        pedir(coach, post("/api/equipos/" + equipo + "/jugadoras/" + carla + "/baja")).andExpect(status().isOk());

        // Bea sigue visible (con activa=false) ordenada por nombre; Carla no aparece.
        pedir(coach, get(rutaRegistro(id)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.jugadoras[*].jugadoraId", contains(ana, bea)))
                .andExpect(jsonPath("$.jugadoras[*].activa", contains(true, false)))
                .andExpect(jsonPath("$.jugadoras[1].asistencia").value("PRESENTE"))
                .andExpect(jsonPath("$.jugadoras[1].nota").value("Ok"));

        // Al quitarle los datos deja de aparecer.
        pedir(coach, conCuerpo(put(rutaRegistro(id)),
                registroReq(null, false, 0, List.of(), List.of(jugadoraReq(bea, null, null)))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.jugadoras[*].jugadoraId", contains(ana)));
    }

    @Test
    void marcarRealizadoYVolverAPlanificadoConservaLoCargadoYSubeVersionSoloSiCambiaElEstado() throws Exception {
        Usuario coach = usuario("coach-reg-estado@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 18");
        int ana = jugadoraCreada(coach, equipo, "Ana", 5, "LIBERO");
        int id = entrenamientoCreado(coach, equipo, "2026-05-16", null, null);
        int[] bloques = agregarBloquesLibres(coach, id, "2026-05-16", "Defensa");
        int versionAntes = versionEntrenamiento(coach, id);

        pedir(coach, conCuerpo(put(rutaRegistro(id)),
                registroReq("Cierre", true, null,
                        List.of(bloqueReq(bloques[0], true, 18)),
                        List.of(jugadoraReq(ana, "PRESENTE", "Firme")))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("REALIZADO"))
                .andExpect(jsonPath("$.version").value(0));
        int versionRealizado = versionEntrenamiento(coach, id);
        assertThat(versionRealizado).isEqualTo(versionAntes + 1);

        // Volver a guardar como REALIZADO no sube la versión del entrenamiento.
        pedir(coach, conCuerpo(put(rutaRegistro(id)),
                registroReq("Cierre corregido", true, 0,
                        List.of(bloqueReq(bloques[0], true, 22)),
                        List.of(jugadoraReq(ana, "PRESENTE", "Firme")))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("REALIZADO"))
                .andExpect(jsonPath("$.version").value(1));
        assertThat(versionEntrenamiento(coach, id)).isEqualTo(versionRealizado);

        // Volver a PLANIFICADO sí sube la versión del entrenamiento y conserva todo.
        pedir(coach, conCuerpo(put(rutaRegistro(id)),
                registroReq("Cierre corregido", false, 1,
                        List.of(bloqueReq(bloques[0], true, 22)),
                        List.of(jugadoraReq(ana, "PRESENTE", "Firme")))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("PLANIFICADO"))
                .andExpect(jsonPath("$.version").value(2))
                .andExpect(jsonPath("$.notaGeneral").value("Cierre corregido"))
                .andExpect(jsonPath("$.bloques[0].minutosReales").value(22))
                .andExpect(jsonPath("$.jugadoras[0].asistencia").value("PRESENTE"))
                .andExpect(jsonPath("$.jugadoras[0].nota").value("Firme"));
        assertThat(versionEntrenamiento(coach, id)).isEqualTo(versionRealizado + 1);
    }

    @Test
    void conflictosDeVersionYEntrenamientoCanceladoDan409SinPisarNada() throws Exception {
        Usuario coach = usuario("coach-reg-409@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int id = entrenamientoCreado(coach, equipo, "2026-05-18", null, null);

        // Todavía no existe registro: mandar version != null da 409.
        pedir(coach, conCuerpo(put(rutaRegistro(id)), registroReq("No", false, 0, List.of(), List.of())))
                .andExpect(status().isConflict());
        pedir(coach, get(rutaRegistro(id))).andExpect(jsonPath("$.version").value(nullValue()));

        // Primera creación.
        pedir(coach, conCuerpo(put(rutaRegistro(id)), registroReq("Original", false, null, List.of(), List.of())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(0));

        // Segunda creación con version = null da 409 sin pisar.
        pedir(coach, conCuerpo(put(rutaRegistro(id)), registroReq("Intruso", true, null, List.of(), List.of())))
                .andExpect(status().isConflict());

        // Avanzar versión a 1 y reintentar con la vieja (0).
        pedir(coach, conCuerpo(put(rutaRegistro(id)), registroReq("Actual", false, 0, List.of(), List.of())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(1));
        pedir(coach, conCuerpo(put(rutaRegistro(id)), registroReq("Viejo", true, 0, List.of(), List.of())))
                .andExpect(status().isConflict());

        pedir(coach, get(rutaRegistro(id)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(1))
                .andExpect(jsonPath("$.estado").value("PLANIFICADO"))
                .andExpect(jsonPath("$.notaGeneral").value("Actual"));

        // Cancelar: GET sigue 200 y PUT da 409.
        pedir(coach, post("/api/entrenamientos/" + id + "/cancelar")).andExpect(status().isOk());
        pedir(coach, get(rutaRegistro(id)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("CANCELADO"))
                .andExpect(jsonPath("$.notaGeneral").value("Actual"));
        pedir(coach, conCuerpo(put(rutaRegistro(id)), registroReq("Cancelado", false, 1, List.of(), List.of())))
                .andExpect(status().isConflict());
    }

    @Test
    void bloquesYJugadorasQueNoCorrespondenSeIgnoranYBorrarUnBloqueBorraSuRegistro() throws Exception {
        Usuario coach = usuario("coach-reg-atrasado@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int otroEquipo = equipoCreado(coach, "Sub 18");
        int ana = jugadoraCreada(coach, equipo, "Ana", 1, null);
        int ajena = jugadoraCreada(coach, otroEquipo, "Ajena", 2, null);
        int id = entrenamientoCreado(coach, equipo, "2026-05-20", null, null);
        int[] bloques = agregarBloquesLibres(coach, id, "2026-05-20", "Uno", "Dos");

        // Bloque inexistente y jugadora de otro equipo se ignoran.
        pedir(coach, conCuerpo(put(rutaRegistro(id)),
                registroReq("Ok", false, null,
                        List.of(bloqueReq(bloques[0], true, 12), bloqueReq(999999, false, 5)),
                        List.of(jugadoraReq(ana, "PRESENTE", null), jugadoraReq(ajena, "PRESENTE", "No")))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(0))
                .andExpect(jsonPath("$.bloques", hasSize(2)))
                .andExpect(jsonPath("$.jugadoras[*].jugadoraId", contains(ana)));
        assertThat(filasEnRegistroBloque(id)).isEqualTo(1);
        assertThat(filasEnRegistroJugadora(id)).isEqualTo(1);

        // Borrar un bloque del plan elimina su fila en registro_bloque.
        int versionPlan = versionEntrenamiento(coach, id);
        Map<String, Object> soloDos = new LinkedHashMap<>();
        soloDos.put("fecha", "2026-05-20");
        soloDos.put("version", versionPlan);
        soloDos.put("bloques", List.of(Map.of("id", bloques[1], "titulo", "Dos", "duracionMinutos", 15)));
        pedir(coach, conCuerpo(put("/api/entrenamientos/" + id), soloDos)).andExpect(status().isOk());
        assertThat(filasEnRegistroBloque(id)).isZero();
    }

    @Test
    void datosInvalidosDan400() throws Exception {
        Usuario coach = usuario("coach-reg-400@test", Rol.COACH);
        int equipo = equipoCreado(coach, "Sub 16");
        int ana = jugadoraCreada(coach, equipo, "Ana", 1, null);
        int id = entrenamientoCreado(coach, equipo, "2026-05-21", null, null);
        int[] bloques = agregarBloquesLibres(coach, id, "2026-05-21", "Uno");

        List<Object> invalidos = List.of(
                Map.of("bloques", List.of(), "jugadoras", List.of()), // falta realizado
                Map.of("realizado", false, "jugadoras", List.of()), // falta bloques
                Map.of("realizado", false, "bloques", List.of()), // falta jugadoras
                registroReq(null, false, null, List.of(bloqueReq(bloques[0], true, -1)), List.of()),
                registroReq(null, false, null, List.of(bloqueReq(bloques[0], true, 601)), List.of()),
                registroReq("a".repeat(4001), false, null, List.of(), List.of()),
                registroReq(null, false, null, List.of(), List.of(jugadoraReq(ana, "PRESENTE", "a".repeat(2001)))),
                registroReq(null, false, null, List.of(), List.of(jugadoraReq(ana, "INVALIDA", null))));

        for (Object body : invalidos) {
            pedir(coach, conCuerpo(put(rutaRegistro(id)), body))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.detail").value(DATOS_INVALIDOS));
        }

        // Repetidos.
        pedir(coach, conCuerpo(put(rutaRegistro(id)),
                registroReq(null, false, null,
                        List.of(bloqueReq(bloques[0], true, 5), bloqueReq(bloques[0], false, 6)),
                        List.of())))
                .andExpect(status().isBadRequest());
        pedir(coach, conCuerpo(put(rutaRegistro(id)),
                registroReq(null, false, null,
                        List.of(),
                        List.of(jugadoraReq(ana, "PRESENTE", null), jugadoraReq(ana, "TARDE", null)))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void registroDeOtroUsuarioDa404YSinSesion401YConPasswordTemporal403() throws Exception {
        Usuario duena = usuario("duena-reg@test", Rol.COACH);
        Usuario otro = usuario("otro-reg@test", Rol.COACH);
        Usuario temporal = usuario("temp-reg@test", Rol.COACH);
        temporal.setDebeCambiarPassword(true);
        usuarios.saveAndFlush(temporal);
        int equipo = equipoCreado(duena, "Sub 16");
        int id = entrenamientoCreado(duena, equipo, "2026-05-22", null, null);

        pedir(otro, get(rutaRegistro(id))).andExpect(status().isNotFound());
        pedir(otro, conCuerpo(put(rutaRegistro(id)), registroReq("Ajeno", true, null, List.of(), List.of())))
                .andExpect(status().isNotFound());

        // No modificó nada para la dueña.
        pedir(duena, get(rutaRegistro(id)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(nullValue()))
                .andExpect(jsonPath("$.estado").value("PLANIFICADO"));

        mvc.perform(get(rutaRegistro(id))).andExpect(status().isUnauthorized());
        pedir(temporal, get(rutaRegistro(id))).andExpect(status().isForbidden());
    }
}
