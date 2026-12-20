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
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.jayway.jsonpath.JsonPath;
import com.voleycoach.model.Rol;
import com.voleycoach.model.Usuario;
import com.voleycoach.repository.EquipoRepository;
import com.voleycoach.repository.JugadoraRepository;
import com.voleycoach.support.ApiTest;

import jakarta.persistence.EntityManager;
import tools.jackson.databind.json.JsonMapper;

// Los endpoints de /api/equipos y de sus jugadoras: datos, archivar, baja,
// borrado y que cada uno vea solo los suyos.
class EquipoControllerTest extends ApiTest {

    private static final String DATOS_INVALIDOS = "Please check the fields: some data is missing or invalid.";

    @Autowired
    JsonMapper jsonMapper;

    @Autowired
    EquipoRepository equipos;

    @Autowired
    JugadoraRepository jugadoras;

    @Autowired
    EntityManager entityManager;

    // Datos de un equipo o de una jugadora: el nombre y lo que agregue el test.
    private static Map<String, Object> datos(String nombre) {
        Map<String, Object> datos = new LinkedHashMap<>();
        datos.put("nombre", nombre);
        return datos;
    }

    private static Map<String, Object> conCampo(String campo, Object valor) {
        Map<String, Object> datos = datos("Nombre");
        datos.put(campo, valor);
        return datos;
    }

    private static Map<String, Object> jugadora(String nombre, Integer numero, String puesto) {
        Map<String, Object> datos = datos(nombre);
        datos.put("numero", numero);
        datos.put("puesto", puesto);
        return datos;
    }

    private MockHttpServletRequestBuilder conCuerpo(MockHttpServletRequestBuilder endpoint, Map<String, Object> datos) {
        return endpoint.contentType(MediaType.APPLICATION_JSON).content(jsonMapper.writeValueAsString(datos));
    }

    // Vacía el contexto de JPA, que el test comparte con los pedidos: así cada
    // uno lee lo que quedó en la base.
    private ResultActions pedir(Usuario usuario, MockHttpServletRequestBuilder endpoint) throws Exception {
        entityManager.flush();
        entityManager.clear();
        return mvc.perform(endpoint.with(conCredenciales(usuario)));
    }

    private int equipoCreado(Usuario usuario, Map<String, Object> datos) throws Exception {
        return leer(pedir(usuario, conCuerpo(post("/api/equipos"), datos)).andExpect(status().isCreated()), "$.id");
    }

    private int jugadoraCreada(Usuario usuario, int equipoId, Map<String, Object> datos) throws Exception {
        return leer(pedir(usuario, conCuerpo(post(ruta(equipoId) + "/jugadoras"), datos))
                .andExpect(status().isCreated()), "$.id");
    }

    private static String ruta(int equipoId) {
        return "/api/equipos/" + equipoId;
    }

    private static String ruta(int equipoId, int jugadoraId) {
        return ruta(equipoId) + "/jugadoras/" + jugadoraId;
    }

    private static <T> T leer(ResultActions resultado, String ruta) throws Exception {
        return JsonPath.read(resultado.andReturn().getResponse().getContentAsString(), ruta);
    }

    @Test
    void crearUnEquipoRecortaLosTextosYLoDejaSinArchivar() throws Exception {
        Usuario coach = usuario("coach-crear-eq@test", Rol.COACH);
        Map<String, Object> datos = datos("  Sub 16  ");
        datos.put("categoria", " Femenino ");
        datos.put("temporada", "   ");

        ResultActions creado = pedir(coach, conCuerpo(post("/api/equipos"), datos))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nombre").value("Sub 16"))
                .andExpect(jsonPath("$.categoria").value("Femenino"))
                .andExpect(jsonPath("$.temporada").isEmpty())
                .andExpect(jsonPath("$.archivado").value(false))
                .andExpect(jsonPath("$.jugadoras", empty()));
        int id = leer(creado, "$.id");
        String creadoEn = leer(creado, "$.creadoEn");

        pedir(coach, get(ruta(id)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Sub 16"))
                .andExpect(jsonPath("$.categoria").value("Femenino"))
                .andExpect(jsonPath("$.temporada").isEmpty())
                .andExpect(jsonPath("$.archivado").value(false))
                .andExpect(jsonPath("$.creadoEn").value(creadoEn));
        assertThat(equipos.findById(id).orElseThrow().getUsuario().getId()).isEqualTo(coach.getId());
    }

    @Test
    void laListaTraeSoloLosPropiosPorNombreConLasJugadorasActivas() throws Exception {
        Usuario coach = usuario("coach-lista-eq@test", Rol.COACH);
        Usuario otro = usuario("otro-lista-eq@test", Rol.COACH);
        int primera = equipoCreado(coach, datos("primera"));
        int mayores = equipoCreado(coach, datos("Mayores"));
        equipoCreado(coach, datos("Sub 14"));
        equipoCreado(otro, datos("De otro"));
        jugadoraCreada(coach, primera, datos("Ana"));
        jugadoraCreada(coach, primera, datos("Bea"));
        int deBaja = jugadoraCreada(coach, primera, datos("Caro"));
        pedir(coach, post(ruta(primera, deBaja) + "/baja")).andExpect(status().isOk());
        pedir(coach, post(ruta(mayores) + "/archivar")).andExpect(status().isOk());

        pedir(coach, get("/api/equipos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].nombre", contains("Mayores", "primera", "Sub 14")))
                .andExpect(jsonPath("$[*].archivado", contains(true, false, false)))
                .andExpect(jsonPath("$[*].jugadorasActivas", contains(0, 2, 0)));
    }

    @Test
    void modificarUnEquipoCambiaSusDatosYConservaElResto() throws Exception {
        Usuario coach = usuario("coach-modificar-eq@test", Rol.COACH);
        Map<String, Object> original = datos("Sub 16");
        original.put("categoria", "Femenino");
        int id = equipoCreado(coach, original);
        jugadoraCreada(coach, id, datos("Ana"));
        pedir(coach, post(ruta(id) + "/archivar")).andExpect(status().isOk());

        Map<String, Object> cambio = datos("Sub 18");
        cambio.put("temporada", "2027");
        pedir(coach, conCuerpo(put(ruta(id)), cambio))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Sub 18"));

        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.nombre").value("Sub 18"))
                .andExpect(jsonPath("$.categoria").isEmpty())
                .andExpect(jsonPath("$.temporada").value("2027"))
                .andExpect(jsonPath("$.archivado").value(true))
                .andExpect(jsonPath("$.jugadoras[*].nombre", contains("Ana")));
    }

    @Test
    void archivarSeRevierteSinPerderDatos() throws Exception {
        Usuario coach = usuario("coach-archivar@test", Rol.COACH);
        int id = equipoCreado(coach, datos("Sub 16"));
        jugadoraCreada(coach, id, datos("Ana"));

        // Dos veces: repetirlo no da error.
        for (int i = 0; i < 2; i++) {
            pedir(coach, post(ruta(id) + "/archivar"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.archivado").value(true));
        }
        pedir(coach, get(ruta(id))).andExpect(jsonPath("$.archivado").value(true));

        pedir(coach, post(ruta(id) + "/desarchivar"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.archivado").value(false));
        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.archivado").value(false))
                .andExpect(jsonPath("$.nombre").value("Sub 16"))
                .andExpect(jsonPath("$.jugadoras[*].nombre", contains("Ana")));
    }

    @Test
    void borrarUnEquipoBorraSusJugadorasYNoLasDeOtro() throws Exception {
        Usuario coach = usuario("coach-borrar-eq@test", Rol.COACH);
        int id = equipoCreado(coach, datos("Para borrar"));
        int queda = equipoCreado(coach, datos("Queda"));
        int ana = jugadoraCreada(coach, id, datos("Ana"));
        int bea = jugadoraCreada(coach, id, datos("Bea"));
        int caro = jugadoraCreada(coach, queda, datos("Caro"));

        pedir(coach, delete(ruta(id))).andExpect(status().isNoContent());

        assertThat(equipos.existsById(id)).isFalse();
        assertThat(jugadoras.existsById(ana)).isFalse();
        assertThat(jugadoras.existsById(bea)).isFalse();
        assertThat(jugadoras.existsById(caro)).isTrue();
        pedir(coach, get(ruta(id))).andExpect(status().isNotFound());
        pedir(coach, delete(ruta(id))).andExpect(status().isNotFound());
    }

    @Test
    void unEquipoConEntrenamientosNoSePuedeBorrarYSigueIgual() throws Exception {
        Usuario coach = usuario("coach-borrar-con-ent@test", Rol.COACH);
        int planificado = equipoCreado(coach, datos("Con planificado"));
        int cancelado = equipoCreado(coach, datos("Con cancelado"));
        int ana = jugadoraCreada(coach, planificado, datos("Ana"));
        pedir(coach, conCuerpo(post("/api/entrenamientos"), Map.of("equipoId", planificado, "fecha", "2026-03-10")))
                .andExpect(status().isCreated());
        int entrenamiento = leer(pedir(coach, conCuerpo(post("/api/entrenamientos"),
                Map.of("equipoId", cancelado, "fecha", "2026-03-10"))).andExpect(status().isCreated()), "$.id");
        pedir(coach, post("/api/entrenamientos/" + entrenamiento + "/cancelar")).andExpect(status().isOk());

        for (int id : List.of(planificado, cancelado)) {
            pedir(coach, delete(ruta(id)))
                    .andExpect(status().isConflict())
                    .andExpect(jsonPath("$.detail").value(
                            "This team has practices and cannot be deleted. You can archive it instead."));
            pedir(coach, get(ruta(id))).andExpect(status().isOk());
        }

        assertThat(jugadoras.existsById(ana)).isTrue();
        pedir(coach, post(ruta(planificado) + "/archivar"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.archivado").value(true));
    }

    @Test
    void borrarUnEquipoAjenoConEntrenamientosSigueDando404() throws Exception {
        Usuario duena = usuario("duena-borrar-ent@test", Rol.COACH);
        Usuario otro = usuario("otro-borrar-ent@test", Rol.COACH);
        int id = equipoCreado(duena, datos("Ajeno"));
        pedir(duena, conCuerpo(post("/api/entrenamientos"), Map.of("equipoId", id, "fecha", "2026-03-10")))
                .andExpect(status().isCreated());

        pedir(otro, delete(ruta(id))).andExpect(status().isNotFound());
    }

    @Test
    void crearJugadorasSoloConNombreOConTodoYConElNumeroRepetido() throws Exception {
        Usuario coach = usuario("coach-jugadoras@test", Rol.COACH);
        int id = equipoCreado(coach, datos("Sub 16"));

        pedir(coach, conCuerpo(post(ruta(id) + "/jugadoras"), jugadora("  Caro ", 7, "LIBERO")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.nombre").value("Caro"))
                .andExpect(jsonPath("$.numero").value(7))
                .andExpect(jsonPath("$.puesto").value("LIBERO"))
                .andExpect(jsonPath("$.activa").value(true))
                .andExpect(jsonPath("$.creadoEn").isString());
        jugadoraCreada(coach, id, jugadora("ana", 7, "ARMADORA"));
        pedir(coach, conCuerpo(post(ruta(id) + "/jugadoras"), datos("Bea")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.numero").isEmpty())
                .andExpect(jsonPath("$.puesto").isEmpty())
                .andExpect(jsonPath("$.activa").value(true));

        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.jugadoras[*].nombre", contains("ana", "Bea", "Caro")))
                .andExpect(jsonPath("$.jugadoras[*].numero", contains(7, null, 7)))
                .andExpect(jsonPath("$.jugadoras[*].puesto", contains("ARMADORA", null, "LIBERO")));
    }

    @Test
    void modificarUnaJugadoraCambiaSusDatosYConservaLaBaja() throws Exception {
        Usuario coach = usuario("coach-modificar-jug@test", Rol.COACH);
        int id = equipoCreado(coach, datos("Sub 16"));
        int ana = jugadoraCreada(coach, id, jugadora("Ana", 4, "PUNTA"));
        pedir(coach, post(ruta(id, ana) + "/baja")).andExpect(status().isOk());

        pedir(coach, conCuerpo(put(ruta(id, ana)), jugadora("Anita", null, "OPUESTA")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Anita"));

        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.jugadoras", hasSize(1)))
                .andExpect(jsonPath("$.jugadoras[0].id").value(ana))
                .andExpect(jsonPath("$.jugadoras[0].nombre").value("Anita"))
                .andExpect(jsonPath("$.jugadoras[0].numero").isEmpty())
                .andExpect(jsonPath("$.jugadoras[0].puesto").value("OPUESTA"))
                .andExpect(jsonPath("$.jugadoras[0].activa").value(false));
    }

    @Test
    void laBajaSeRevierteSinPerderDatos() throws Exception {
        Usuario coach = usuario("coach-baja@test", Rol.COACH);
        int id = equipoCreado(coach, datos("Sub 16"));
        int ana = jugadoraCreada(coach, id, jugadora("Ana", 4, "CENTRAL"));

        for (int i = 0; i < 2; i++) {
            pedir(coach, post(ruta(id, ana) + "/baja"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.activa").value(false));
        }
        pedir(coach, get(ruta(id))).andExpect(jsonPath("$.jugadoras[0].activa").value(false));

        pedir(coach, post(ruta(id, ana) + "/alta"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activa").value(true));
        pedir(coach, get(ruta(id)))
                .andExpect(jsonPath("$.jugadoras[0].activa").value(true))
                .andExpect(jsonPath("$.jugadoras[0].nombre").value("Ana"))
                .andExpect(jsonPath("$.jugadoras[0].numero").value(4))
                .andExpect(jsonPath("$.jugadoras[0].puesto").value("CENTRAL"));
    }

    @Test
    void borrarUnaJugadoraEsDefinitivo() throws Exception {
        Usuario coach = usuario("coach-borrar-jug@test", Rol.COACH);
        int id = equipoCreado(coach, datos("Sub 16"));
        int ana = jugadoraCreada(coach, id, datos("Ana"));
        jugadoraCreada(coach, id, datos("Bea"));

        pedir(coach, delete(ruta(id, ana))).andExpect(status().isNoContent());

        pedir(coach, get(ruta(id))).andExpect(jsonPath("$.jugadoras[*].nombre", contains("Bea")));
        pedir(coach, delete(ruta(id, ana))).andExpect(status().isNotFound());
    }

    // Los endpoints que llevan el id de una jugadora.
    private List<MockHttpServletRequestBuilder> endpointsDeJugadora(int equipoId, int jugadoraId) {
        return List.of(
                conCuerpo(put(ruta(equipoId, jugadoraId)), datos("Intrusa")),
                post(ruta(equipoId, jugadoraId) + "/baja"),
                post(ruta(equipoId, jugadoraId) + "/alta"),
                delete(ruta(equipoId, jugadoraId)));
    }

    // Todos los que llevan el id de un equipo, también los de jugadoras.
    private List<MockHttpServletRequestBuilder> endpointsConId(int equipoId, int jugadoraId) {
        List<MockHttpServletRequestBuilder> endpoints = new ArrayList<>(List.of(
                get(ruta(equipoId)),
                conCuerpo(put(ruta(equipoId)), datos("Intruso")),
                post(ruta(equipoId) + "/archivar"),
                post(ruta(equipoId) + "/desarchivar"),
                conCuerpo(post(ruta(equipoId) + "/jugadoras"), datos("Intrusa"))));
        endpoints.addAll(endpointsDeJugadora(equipoId, jugadoraId));
        endpoints.add(delete(ruta(equipoId)));
        return endpoints;
    }

    @Test
    void elEquipoDeOtroUsuarioDa404EnTodosLosEndpoints() throws Exception {
        Usuario duena = usuario("duena-eq@test", Rol.COACH);
        Usuario otro = usuario("otro-404-eq@test", Rol.COACH);
        Usuario admin = usuario("admin-404-eq@test", Rol.ADMIN);
        int id = equipoCreado(duena, datos("Ajeno"));
        int ana = jugadoraCreada(duena, id, datos("Ana"));

        for (Usuario intruso : List.of(otro, admin)) {
            for (MockHttpServletRequestBuilder endpoint : endpointsConId(id, ana)) {
                pedir(intruso, endpoint).andExpect(status().isNotFound());
            }
            pedir(intruso, get("/api/equipos")).andExpect(jsonPath("$", empty()));
        }

        pedir(duena, get(ruta(id)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Ajeno"))
                .andExpect(jsonPath("$.archivado").value(false))
                .andExpect(jsonPath("$.jugadoras[*].nombre", contains("Ana")))
                .andExpect(jsonPath("$.jugadoras[0].activa").value(true));
    }

    @Test
    void unEquipoQueNoExisteDa404() throws Exception {
        Usuario coach = usuario("coach-no-existe-eq@test", Rol.COACH);

        for (MockHttpServletRequestBuilder endpoint : endpointsConId(999_999, 999_999)) {
            pedir(coach, endpoint).andExpect(status().isNotFound());
        }
    }

    @Test
    void unaJugadoraDeOtroEquipoOQueNoExisteDa404() throws Exception {
        Usuario coach = usuario("coach-otro-equipo@test", Rol.COACH);
        int id = equipoCreado(coach, datos("Sub 16"));
        int otroEquipo = equipoCreado(coach, datos("Sub 18"));
        int ana = jugadoraCreada(coach, otroEquipo, datos("Ana"));

        for (int jugadoraId : List.of(ana, 999_999)) {
            for (MockHttpServletRequestBuilder endpoint : endpointsDeJugadora(id, jugadoraId)) {
                pedir(coach, endpoint).andExpect(status().isNotFound());
            }
        }

        pedir(coach, get(ruta(otroEquipo)))
                .andExpect(jsonPath("$.jugadoras[*].nombre", contains("Ana")))
                .andExpect(jsonPath("$.jugadoras[0].activa").value(true));
    }

    @Test
    void unEquipoConDatosInvalidosDa400AlCrearYAlModificar() throws Exception {
        Usuario coach = usuario("coach-invalidos-eq@test", Rol.COACH);
        int id = equipoCreado(coach, datos("Original"));
        List<Map<String, Object>> invalidos = List.of(
                Map.of(),
                datos("   "),
                datos("n".repeat(101)),
                conCampo("categoria", "c".repeat(51)),
                conCampo("temporada", "t".repeat(21)));

        for (Map<String, Object> datos : invalidos) {
            for (MockHttpServletRequestBuilder endpoint : List.of(post("/api/equipos"), put(ruta(id)))) {
                pedir(coach, conCuerpo(endpoint, datos))
                        .andExpect(status().isBadRequest())
                        .andExpect(jsonPath("$.detail").value(DATOS_INVALIDOS));
            }
        }

        pedir(coach, get("/api/equipos")).andExpect(jsonPath("$[*].nombre", contains("Original")));
    }

    @Test
    void unaJugadoraConDatosInvalidosDa400AlCrearYAlModificar() throws Exception {
        Usuario coach = usuario("coach-invalidos-jug@test", Rol.COACH);
        int id = equipoCreado(coach, datos("Sub 16"));
        int ana = jugadoraCreada(coach, id, datos("Ana"));
        List<Map<String, Object>> invalidos = List.of(
                Map.of(),
                datos("   "),
                datos("n".repeat(101)),
                conCampo("numero", -1),
                conCampo("numero", 100),
                conCampo("numero", "diez"),
                conCampo("puesto", "COACH"));

        for (Map<String, Object> datos : invalidos) {
            for (MockHttpServletRequestBuilder endpoint : List.of(
                    post(ruta(id) + "/jugadoras"), put(ruta(id, ana)))) {
                pedir(coach, conCuerpo(endpoint, datos))
                        .andExpect(status().isBadRequest())
                        .andExpect(jsonPath("$.detail").value(DATOS_INVALIDOS));
            }
        }

        pedir(coach, get(ruta(id))).andExpect(jsonPath("$.jugadoras[*].nombre", contains("Ana")));
    }

    @Test
    void losLimitesDeLosDatosYTodosLosPuestosSeAceptan() throws Exception {
        Usuario coach = usuario("coach-limites-eq@test", Rol.COACH);
        Map<String, Object> equipo = datos("n".repeat(100));
        equipo.put("categoria", "c".repeat(50));
        equipo.put("temporada", "t".repeat(20));
        int id = equipoCreado(coach, equipo);

        jugadoraCreada(coach, id, jugadora("n".repeat(100), 0, null));
        for (String puesto : List.of("ARMADORA", "CENTRAL", "PUNTA", "OPUESTA", "LIBERO")) {
            jugadoraCreada(coach, id, jugadora(puesto, 99, puesto));
        }

        pedir(coach, get(ruta(id))).andExpect(jsonPath("$.jugadoras", hasSize(6)));
    }

    private List<MockHttpServletRequestBuilder> todosLosEndpoints() {
        List<MockHttpServletRequestBuilder> endpoints = new ArrayList<>(endpointsConId(1, 1));
        endpoints.add(get("/api/equipos"));
        endpoints.add(conCuerpo(post("/api/equipos"), datos("Nuevo")));
        return endpoints;
    }

    @Test
    void conLaPasswordPendienteTodosDan403() throws Exception {
        Usuario coach = usuario("coach-pendiente-eq@test", Rol.COACH);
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

    private static final String DIBUJO_CON_JUGADORA = """
            { "version": 1,
              "elementos": [ { "id": "j1", "tipo": "jugadora", "puesto": "armadora" } ],
              "pasos": [ { "duracionMs": 1000, "posiciones": { "j1": { "x": 1.0, "y": 1.0 } } } ] }
            """;

    // Un entrenamiento del equipo con un bloque cuya jugadora j1 es la dada.
    // Devuelve el id del entrenamiento y el del bloque.
    private int[] entrenamientoConAsignada(Usuario usuario, int equipoId, int jugadoraId) throws Exception {
        Map<String, Object> ejercicio = new LinkedHashMap<>();
        ejercicio.put("nombre", "Con jugadora");
        ejercicio.put("objetivo", "RECEPCION");
        ejercicio.put("nivel", "INTERMEDIO");
        ejercicio.put("dibujo", jsonMapper.readTree(DIBUJO_CON_JUGADORA));
        int ejercicioId = leer(pedir(usuario, conCuerpo(post("/api/ejercicios"), ejercicio))
                .andExpect(status().isCreated()), "$.id");
        int id = leer(pedir(usuario, conCuerpo(post("/api/entrenamientos"),
                Map.of("equipoId", equipoId, "fecha", "2026-03-10"))).andExpect(status().isCreated()), "$.id");
        guardarBloque(usuario, id, 0, Map.of("ejercicioId", ejercicioId)).andExpect(status().isOk());
        int bloque = leer(pedir(usuario, get("/api/entrenamientos/" + id)), "$.bloques[0].id");
        guardarBloque(usuario, id, 1, Map.of("id", bloque,
                "asignaciones", List.of(Map.of("elementoId", "j1", "jugadoraId", jugadoraId))))
                .andExpect(status().isOk());
        return new int[] {id, bloque};
    }

    private ResultActions guardarBloque(Usuario usuario, int id, int version, Map<String, Object> bloque)
            throws Exception {
        Map<String, Object> cambio = new LinkedHashMap<>();
        cambio.put("fecha", "2026-03-10");
        cambio.put("version", version == 0 ? 0 : leer(pedir(usuario, get("/api/entrenamientos/" + id)), "$.version"));
        cambio.put("bloques", List.of(bloque));
        return pedir(usuario, conCuerpo(put("/api/entrenamientos/" + id), cambio));
    }

    @Test
    void unaJugadoraAsignadaEnUnEntrenamientoNoSePuedeBorrarYSigueIgual() throws Exception {
        Usuario coach = usuario("coach-borrar-jug-asignada@test", Rol.COACH);
        int planificado = equipoCreado(coach, datos("Con planificado"));
        int cancelado = equipoCreado(coach, datos("Con cancelado"));
        int ana = jugadoraCreada(coach, planificado, datos("Ana"));
        int bea = jugadoraCreada(coach, cancelado, datos("Bea"));
        int libre = jugadoraCreada(coach, planificado, datos("Libre"));
        entrenamientoConAsignada(coach, planificado, ana);
        int[] enCancelado = entrenamientoConAsignada(coach, cancelado, bea);
        pedir(coach, post("/api/entrenamientos/" + enCancelado[0] + "/cancelar")).andExpect(status().isOk());

        for (int[] par : List.of(new int[] {planificado, ana}, new int[] {cancelado, bea})) {
            pedir(coach, delete(ruta(par[0], par[1])))
                    .andExpect(status().isConflict())
                    .andExpect(jsonPath("$.detail").value(
                            "This player is assigned to a practice and cannot be deleted. You can deactivate her instead."));
            assertThat(jugadoras.existsById(par[1])).isTrue();
        }
        pedir(coach, get(ruta(planificado))).andExpect(jsonPath("$.jugadoras", hasSize(2)));

        // Una que nunca se asignó, del mismo equipo, sí se borra.
        pedir(coach, delete(ruta(planificado, libre))).andExpect(status().isNoContent());
        assertThat(jugadoras.existsById(libre)).isFalse();
        // Dada de baja sigue asignada y se ve.
        pedir(coach, post(ruta(planificado, ana) + "/baja")).andExpect(status().isOk());
        pedir(coach, delete(ruta(planificado, ana))).andExpect(status().isConflict());
    }

    @Test
    void despuesDeQuitarlaDelBloqueLaJugadoraSePuedeBorrar() throws Exception {
        Usuario coach = usuario("coach-borrar-jug-quitada@test", Rol.COACH);
        int equipo = equipoCreado(coach, datos("Sub 16"));
        int ana = jugadoraCreada(coach, equipo, datos("Ana"));
        int[] ids = entrenamientoConAsignada(coach, equipo, ana);
        pedir(coach, delete(ruta(equipo, ana))).andExpect(status().isConflict());

        guardarBloque(coach, ids[0], 1, Map.of("id", ids[1], "asignaciones", List.of())).andExpect(status().isOk());

        pedir(coach, delete(ruta(equipo, ana))).andExpect(status().isNoContent());
        assertThat(jugadoras.existsById(ana)).isFalse();
    }

    @Test
    void borrarLaJugadoraAsignadaDeOtroUsuarioSigueDando404() throws Exception {
        Usuario duena = usuario("duena-borrar-jug-asignada@test", Rol.COACH);
        Usuario otro = usuario("otro-borrar-jug-asignada@test", Rol.COACH);
        int equipo = equipoCreado(duena, datos("Ajeno"));
        int ana = jugadoraCreada(duena, equipo, datos("Ana"));
        entrenamientoConAsignada(duena, equipo, ana);

        pedir(otro, delete(ruta(equipo, ana))).andExpect(status().isNotFound());
        assertThat(jugadoras.existsById(ana)).isTrue();
    }

    private ResultActions guardarRegistro(
            Usuario usuario, int entrenamientoId, Integer version, List<Map<String, Object>> datosJugadoras)
            throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("realizado", false);
        body.put("version", version);
        body.put("bloques", List.of());
        body.put("jugadoras", datosJugadoras);
        return pedir(usuario, conCuerpo(put("/api/entrenamientos/" + entrenamientoId + "/registro"), body));
    }

    @Test
    void unaJugadoraConAsistenciaONotaNoSePuedeBorrarPeroUnaSinDatosSi() throws Exception {
        Usuario coach = usuario("coach-borrar-jug-reg@test", Rol.COACH);
        Usuario otro = usuario("otro-borrar-jug-reg@test", Rol.COACH);
        int equipo = equipoCreado(coach, datos("Sub 16"));
        int conAsistencia = jugadoraCreada(coach, equipo, datos("Ana"));
        int conNota = jugadoraCreada(coach, equipo, datos("Bea"));
        int sinDatos = jugadoraCreada(coach, equipo, datos("Carla"));
        int entrenamiento = leer(pedir(coach, conCuerpo(post("/api/entrenamientos"),
                Map.of("equipoId", equipo, "fecha", "2026-06-05"))).andExpect(status().isCreated()), "$.id");

        Map<String, Object> sinNada = new LinkedHashMap<>();
        sinNada.put("jugadoraId", sinDatos);
        sinNada.put("asistencia", null);
        sinNada.put("nota", "   ");
        guardarRegistro(coach, entrenamiento, null, List.of(
                Map.of("jugadoraId", conAsistencia, "asistencia", "PRESENTE"),
                Map.of("jugadoraId", conNota, "nota", "Buen saque"),
                sinNada))
                .andExpect(status().isOk());

        // Con asistencia o nota da 409 y sigue existiendo.
        for (int id : List.of(conAsistencia, conNota)) {
            pedir(coach, delete(ruta(equipo, id)))
                    .andExpect(status().isConflict())
                    .andExpect(jsonPath("$.detail").value(
                            "This player has attendance or notes in a practice and cannot be deleted. You can deactivate her instead."));
            assertThat(jugadoras.existsById(id)).isTrue();
        }
        // Para otro usuario sigue siendo 404.
        pedir(otro, delete(ruta(equipo, conAsistencia))).andExpect(status().isNotFound());

        // Enviada sin asistencia ni nota no deja fila y sí se puede borrar.
        pedir(coach, delete(ruta(equipo, sinDatos))).andExpect(status().isNoContent());
        assertThat(jugadoras.existsById(sinDatos)).isFalse();

        // Si se le limpian los datos del registro, sí se puede borrar.
        guardarRegistro(coach, entrenamiento, 0, List.of(
                Map.of("jugadoraId", conNota, "nota", "Buen saque")))
                .andExpect(status().isOk());
        pedir(coach, delete(ruta(equipo, conAsistencia))).andExpect(status().isNoContent());
        assertThat(jugadoras.existsById(conAsistencia)).isFalse();
    }
}
