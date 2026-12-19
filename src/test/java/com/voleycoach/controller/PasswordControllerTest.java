package com.voleycoach.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import com.jayway.jsonpath.JsonPath;
import com.voleycoach.model.Rol;
import com.voleycoach.model.Usuario;
import com.voleycoach.support.ApiTest;

import jakarta.persistence.EntityManager;

// POST /api/yo/password (cambio propio) y POST /api/usuarios/{id}/reset-password.
class PasswordControllerTest extends ApiTest {

    private static final String DETALLE_ACTUAL_INCORRECTA = "La contraseña actual no es correcta.";
    private static final String DETALLE_DEMASIADOS_INTENTOS = "Demasiados intentos. Probá de nuevo en unos minutos.";

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    EntityManager entityManager;

    private ResultActions login(String email, String password) throws Exception {
        return mvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\": \"" + email + "\", \"password\": \"" + password + "\"}"));
    }

    private ResultActions refresh(String refreshToken) throws Exception {
        return mvc.perform(post("/api/auth/refresh").cookie(conCookieRefresh(refreshToken)));
    }

    private ResultActions cambiar(RequestPostProcessor credenciales, String actual, String nueva) throws Exception {
        return mvc.perform(post("/api/yo/password")
                .with(credenciales)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"passwordActual\": \"" + actual + "\", \"passwordNueva\": \"" + nueva + "\"}"));
    }

    private ResultActions resetear(RequestPostProcessor credenciales, int id, String password) throws Exception {
        return mvc.perform(post("/api/usuarios/" + id + "/reset-password")
                .with(credenciales)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"password\": \"" + password + "\"}"));
    }

    private static String accessToken(ResultActions resultado) throws Exception {
        return JsonPath.read(resultado.andReturn().getResponse().getContentAsString(), "$.accessToken");
    }

    private String hash(int id) {
        return usuarios.findById(id).orElseThrow().getPasswordHash();
    }

    private int intentos(int usuarioId) {
        entityManager.flush();
        return jdbc.queryForObject("SELECT intentos_fallidos FROM usuario WHERE id = ?", Integer.class, usuarioId);
    }

    private Instant bloqueadoHasta(int usuarioId) {
        entityManager.flush();
        Timestamp valor = jdbc.queryForObject(
                "SELECT bloqueado_hasta FROM usuario WHERE id = ?", Timestamp.class, usuarioId);
        return valor == null ? null : valor.toInstant();
    }

    private int eventos(int usuarioId, String tipo) {
        entityManager.flush();
        return jdbc.queryForObject(
                "SELECT count(*) FROM evento_auditoria WHERE afectado_id = ? AND tipo = ?",
                Integer.class, usuarioId, tipo);
    }

    private void bloqueadoHastaPorJdbc(int usuarioId, Instant valor) {
        entityManager.flush();
        jdbc.update("UPDATE usuario SET bloqueado_hasta = ? WHERE id = ?", Timestamp.from(valor), usuarioId);
        entityManager.clear();
    }

    private void fallarCambio(Usuario usuario, int veces) throws Exception {
        for (int i = 0; i < veces; i++) {
            cambiar(conCredenciales(usuario), "incorrecta-larga", "clave-nueva-larga")
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.detail").value(DETALLE_ACTUAL_INCORRECTA));
        }
    }

    private void fallarLogin(String email, int veces) throws Exception {
        for (int i = 0; i < veces; i++) {
            login(email, "incorrecta-larga").andExpect(status().isUnauthorized());
        }
    }

    // Cambio propio

    @Test
    void elCambioCorrectoCierraLasSesionesViejasYDevuelveUnParQueSirve() throws Exception {
        Usuario coach = usuario("coach-cambio@test", Rol.COACH);
        int id = coach.getId();
        String refreshViejo = refreshTokenDeLaCookie(login(coach.getEmail(), PASSWORD).andExpect(status().isOk()));
        String refreshViejo2 = refreshTokenDeLaCookie(login(coach.getEmail(), PASSWORD).andExpect(status().isOk()));

        ResultActions resultado = cambiar(conCredenciales(coach), PASSWORD, "clave-nueva-larga")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tipo").value("Bearer"))
                .andExpect(jsonPath("$.refreshToken").doesNotExist());

        login(coach.getEmail(), PASSWORD).andExpect(status().isUnauthorized());
        refresh(refreshViejo).andExpect(status().isUnauthorized());
        refresh(refreshViejo2).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/yo").with(conToken(accessToken(resultado))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id));
        refresh(refreshTokenDeLaCookie(resultado)).andExpect(status().isOk());
        login(coach.getEmail(), "clave-nueva-larga").andExpect(status().isOk());
        assertThat(usuarios.findById(id).orElseThrow().isDebeCambiarPassword()).isFalse();
    }

    @Test
    void conLaActualIncorrectaDa400YNadaCambia() throws Exception {
        Usuario coach = usuario("coach-actual@test", Rol.COACH);
        int id = coach.getId();
        String refreshToken = refreshTokenDeLaCookie(login(coach.getEmail(), PASSWORD).andExpect(status().isOk()));
        String hashAntes = hash(id);

        cambiar(conCredenciales(coach), "incorrecta-larga", "clave-nueva-larga")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value(DETALLE_ACTUAL_INCORRECTA));

        assertThat(hash(id)).isEqualTo(hashAntes);
        // Suma al mismo contador que el login (decisión 61).
        assertThat(intentos(id)).isEqualTo(1);
        refresh(refreshToken).andExpect(status().isOk());
        login(coach.getEmail(), PASSWORD).andExpect(status().isOk());
        assertThat(intentos(id)).isZero();

        // Más de 72 bytes: mismo 400, no un 500.
        String larga = "ñ".repeat(40);
        cambiar(conCredenciales(coach), larga, "clave-nueva-larga")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value(DETALLE_ACTUAL_INCORRECTA));
        assertThat(intentos(id)).isEqualTo(1);
        login(coach.getEmail(), larga).andExpect(status().isUnauthorized());
    }

    @Test
    void cincoActualesIncorrectasBloqueanLoginYCambioPorQuinceMinutos() throws Exception {
        Usuario coach = usuario("coach-cinco-cambio@test", Rol.COACH);
        int id = coach.getId();
        String hashAntes = hash(id);

        fallarCambio(coach, 5);

        Instant hasta = bloqueadoHasta(id);
        assertThat(hash(id)).isEqualTo(hashAntes);
        assertThat(intentos(id)).isZero();
        assertThat(Duration.between(Instant.now(), hasta))
                .isBetween(Duration.ofMinutes(14), Duration.ofMinutes(15));
        assertThat(eventos(id, "BLOQUEO_AUTOMATICO")).isEqualTo(1);
        assertThat(eventos(id, "LOGIN_FALLIDO")).isZero();

        login(coach.getEmail(), PASSWORD).andExpect(status().isUnauthorized());
        cambiar(conCredenciales(coach), PASSWORD, "clave-nueva-larga")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value(DETALLE_DEMASIADOS_INTENTOS));

        // Estando bloqueado, otro intento no suma ni alarga el bloqueo.
        cambiar(conCredenciales(coach), "incorrecta-larga", "clave-nueva-larga")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value(DETALLE_DEMASIADOS_INTENTOS));
        assertThat(intentos(id)).isZero();
        assertThat(bloqueadoHasta(id)).isEqualTo(hasta);
        assertThat(eventos(id, "BLOQUEO_AUTOMATICO")).isEqualTo(1);
    }

    @Test
    void erroresDeLoginYCambioSumanJuntos() throws Exception {
        Usuario primeroLogin = usuario("coach-3y2@test", Rol.COACH);
        fallarLogin(primeroLogin.getEmail(), 3);
        fallarCambio(primeroLogin, 2);

        login(primeroLogin.getEmail(), PASSWORD).andExpect(status().isUnauthorized());
        cambiar(conCredenciales(primeroLogin), PASSWORD, "clave-nueva-larga")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value(DETALLE_DEMASIADOS_INTENTOS));

        Usuario primeroCambio = usuario("coach-2y3@test", Rol.COACH);
        fallarCambio(primeroCambio, 2);
        fallarLogin(primeroCambio.getEmail(), 3);

        cambiar(conCredenciales(primeroCambio), PASSWORD, "clave-nueva-larga")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value(DETALLE_DEMASIADOS_INTENTOS));
        login(primeroCambio.getEmail(), PASSWORD).andExpect(status().isUnauthorized());
    }

    @Test
    void duranteElBloqueoLaSesionSigueRenovandoYAlVencerVuelveAFuncionar() throws Exception {
        Usuario coach = usuario("coach-bloqueo-vence@test", Rol.COACH);
        int id = coach.getId();
        String refreshToken = refreshTokenDeLaCookie(login(coach.getEmail(), PASSWORD).andExpect(status().isOk()));

        fallarCambio(coach, 5);
        cambiar(conCredenciales(coach), PASSWORD, "clave-nueva-larga")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value(DETALLE_DEMASIADOS_INTENTOS));

        refresh(refreshToken).andExpect(status().isOk());

        bloqueadoHastaPorJdbc(id, Instant.now().minusSeconds(1));

        cambiar(conCredenciales(coach), PASSWORD, "clave-nueva-larga")
                .andExpect(status().isOk());
        assertThat(bloqueadoHasta(id)).isNull();
        assertThat(intentos(id)).isZero();
        login(coach.getEmail(), "clave-nueva-larga").andExpect(status().isOk());
    }

    @Test
    void unCambioCorrectoDejaElContadorEnCeroYUnaNuevaInvalidaOIgualNoSuma() throws Exception {
        Usuario coach = usuario("coach-reset-contador@test", Rol.COACH);
        int id = coach.getId();

        fallarCambio(coach, 2);
        assertThat(intentos(id)).isEqualTo(2);

        cambiar(conCredenciales(coach), PASSWORD, "123456789")
                .andExpect(status().isBadRequest());
        assertThat(intentos(id)).isEqualTo(2);

        cambiar(conCredenciales(coach), PASSWORD, PASSWORD)
                .andExpect(status().isBadRequest());
        assertThat(intentos(id)).isEqualTo(2);

        cambiar(conCredenciales(coach), PASSWORD, "clave-nueva-larga")
                .andExpect(status().isOk());
        assertThat(intentos(id)).isZero();
    }

    @Test
    void laNuevaDe9CaracteresDeMasDe72BytesOSoloEspaciosDa400YNadaCambia() throws Exception {
        Usuario coach = usuario("coach-invalida@test", Rol.COACH);
        int id = coach.getId();
        String hashAntes = hash(id);

        for (String nueva : new String[] { "123456789", "ñ".repeat(40), "a".repeat(73), " ".repeat(12) }) {
            cambiar(conCredenciales(coach), PASSWORD, nueva)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.detail").isNotEmpty());
        }
        mvc.perform(post("/api/yo/password")
                .with(conCredenciales(coach))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"passwordActual\": \"" + PASSWORD + "\"}"))
                .andExpect(status().isBadRequest());

        assertThat(hash(id)).isEqualTo(hashAntes);
        login(coach.getEmail(), PASSWORD).andExpect(status().isOk());
    }

    @Test
    void laNuevaIgualALaActualDa400YNadaCambia() throws Exception {
        Usuario coach = usuario("coach-igual@test", Rol.COACH);
        coach.setDebeCambiarPassword(true);
        int id = coach.getId();
        String refreshToken = refreshTokenDeLaCookie(login(coach.getEmail(), PASSWORD).andExpect(status().isOk()));
        String hashAntes = hash(id);

        cambiar(conCredenciales(coach), PASSWORD, PASSWORD)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("La contraseña nueva tiene que ser distinta de la actual."));

        assertThat(hash(id)).isEqualTo(hashAntes);
        assertThat(usuarios.findById(id).orElseThrow().isDebeCambiarPassword()).isTrue();
        refresh(refreshToken).andExpect(status().isOk());
        login(coach.getEmail(), PASSWORD).andExpect(status().isOk());
    }

    @Test
    void laNuevaDeExactamente10CaracteresYDe72BytesSeAcepta() throws Exception {
        Usuario coach = usuario("coach-limites@test", Rol.COACH);
        String diez = "abcdefghij";
        String setentaYDosBytes = "ñ".repeat(36);

        cambiar(conCredenciales(coach), PASSWORD, diez).andExpect(status().isOk());
        login(coach.getEmail(), diez).andExpect(status().isOk());
        cambiar(conCredenciales(coach), diez, setentaYDosBytes).andExpect(status().isOk());
        login(coach.getEmail(), setentaYDosBytes).andExpect(status().isOk());
    }

    @Test
    void sinTokenElCambioDa401() throws Exception {
        mvc.perform(post("/api/yo/password")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"passwordActual\": \"x\", \"passwordNueva\": \"clave-nueva-larga\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void conLaPasswordTemporalTodoDa403SalvoElCambio() throws Exception {
        Usuario admin = usuario("admin-temporal@test", Rol.ADMIN);
        admin.setDebeCambiarPassword(true);
        int id = admin.getId();

        mvc.perform(get("/api/yo").with(conCredenciales(admin))).andExpect(status().isForbidden());

        ResultActions resultado = cambiar(conCredenciales(admin), PASSWORD, "clave-nueva-larga")
                .andExpect(status().isOk());

        mvc.perform(get("/api/yo").with(conToken(accessToken(resultado))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id));
        assertThat(usuarios.findById(id).orElseThrow().isDebeCambiarPassword()).isFalse();
    }

    @Test
    void conBloqueoManualOInactivoYAccessTokenVigenteDa403YNoCambia() throws Exception {
        Usuario bloqueado = usuario("coach-bloqueado-cambio@test", Rol.COACH);
        bloqueado.setBloqueoManual(true);
        Usuario inactivo = usuario("coach-inactivo-cambio@test", Rol.COACH, false);
        String hashBloqueado = hash(bloqueado.getId());
        String hashInactivo = hash(inactivo.getId());

        cambiar(conCredenciales(bloqueado), PASSWORD, "clave-nueva-larga").andExpect(status().isForbidden());
        cambiar(conCredenciales(inactivo), PASSWORD, "clave-nueva-larga").andExpect(status().isForbidden());

        assertThat(hash(bloqueado.getId())).isEqualTo(hashBloqueado);
        assertThat(hash(inactivo.getId())).isEqualTo(hashInactivo);
    }

    // Reseteo por el administrador

    @Test
    void elReseteoCierraLasSesionesYDejaLaPasswordTemporalPendienteDeCambio() throws Exception {
        Usuario admin = usuario("admin-reset@test", Rol.ADMIN);
        Usuario coach = usuario("coach-reset@test", Rol.COACH);
        int id = coach.getId();
        String refreshViejo = refreshTokenDeLaCookie(login(coach.getEmail(), PASSWORD).andExpect(status().isOk()));

        resetear(conCredenciales(admin), id, "temporal-larga-1").andExpect(status().isNoContent());

        refresh(refreshViejo).andExpect(status().isUnauthorized());
        login(coach.getEmail(), PASSWORD).andExpect(status().isUnauthorized());
        ResultActions entrada = login(coach.getEmail(), "temporal-larga-1").andExpect(status().isOk());
        assertThat(usuarios.findById(id).orElseThrow().isDebeCambiarPassword()).isTrue();
        mvc.perform(get("/api/yo").with(conToken(accessToken(entrada)))).andExpect(status().isForbidden());
    }

    @Test
    void elReseteoInvalidoDa400YNadaCambia() throws Exception {
        Usuario admin = usuario("admin-reset-invalido@test", Rol.ADMIN);
        Usuario coach = usuario("coach-reset-invalido@test", Rol.COACH);
        int id = coach.getId();
        String hashAntes = hash(id);

        for (String password : new String[] { "123456789", "ñ".repeat(40), " ".repeat(12) }) {
            resetear(conCredenciales(admin), id, password).andExpect(status().isBadRequest());
        }
        mvc.perform(post("/api/usuarios/" + id + "/reset-password")
                .with(conCredenciales(admin))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
                .andExpect(status().isBadRequest());

        assertThat(hash(id)).isEqualTo(hashAntes);
        assertThat(usuarios.findById(id).orElseThrow().isDebeCambiarPassword()).isFalse();
    }

    @Test
    void reseteaUnUsuarioInexistenteDa404() throws Exception {
        Usuario admin = usuario("admin-reset-404@test", Rol.ADMIN);

        resetear(conCredenciales(admin), 999999, "temporal-larga-1").andExpect(status().isNotFound());
    }
}
