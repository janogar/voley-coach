package com.voleycoach.controller;

import static org.assertj.core.api.Assertions.assertThat;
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

import com.voleycoach.model.Rol;
import com.voleycoach.model.Usuario;
import com.voleycoach.service.RefreshTokenService;
import com.voleycoach.support.ApiTest;

import jakarta.persistence.EntityManager;

// Bloqueo automático (5 contraseñas incorrectas, 15 minutos) y bloqueo manual
// del administrador.
class BloqueoControllerTest extends ApiTest {

    private static final String DETALLE_LOGIN_FALLIDO = "Email o contraseña incorrectos";

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    EntityManager entityManager;

    @Autowired
    RefreshTokenService refreshTokenService;

    private ResultActions login(String email, String password) throws Exception {
        return mvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\": \"" + email + "\", \"password\": \"" + password + "\"}"));
    }

    private ResultActions refresh(String refreshToken) throws Exception {
        return mvc.perform(post("/api/auth/refresh").cookie(conCookieRefresh(refreshToken)));
    }

    private void fallar(String email, int veces) throws Exception {
        for (int i = 0; i < veces; i++) {
            login(email, "incorrecta-larga").andExpect(status().isUnauthorized());
        }
    }

    private void esperarLogin401(String email, String password) throws Exception {
        login(email, password)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value(DETALLE_LOGIN_FALLIDO));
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

    private boolean bloqueoManual(int usuarioId) {
        entityManager.flush();
        return jdbc.queryForObject("SELECT bloqueo_manual FROM usuario WHERE id = ?", Boolean.class, usuarioId);
    }

    // Simula que el bloqueo automático vence en ese momento.
    private void bloqueadoHastaPorJdbc(int usuarioId, Instant valor) {
        entityManager.flush();
        jdbc.update("UPDATE usuario SET bloqueado_hasta = ? WHERE id = ?", Timestamp.from(valor), usuarioId);
        entityManager.clear();
    }

    private ResultActions accion(Usuario admin, int id, String accion) throws Exception {
        return mvc.perform(post("/api/usuarios/" + id + "/" + accion).with(conCredenciales(admin)));
    }

    // Bloqueo automático

    @Test
    void cuatroFallosNoBloqueanYUnLoginCorrectoReiniciaLaCuenta() throws Exception {
        Usuario coach = usuario("coach-cuatro@test", Rol.COACH);
        int id = coach.getId();

        fallar(coach.getEmail(), 4);
        assertThat(intentos(id)).isEqualTo(4);
        login(coach.getEmail(), PASSWORD).andExpect(status().isOk());
        assertThat(intentos(id)).isZero();

        fallar(coach.getEmail(), 4);
        login(coach.getEmail(), PASSWORD).andExpect(status().isOk());
        assertThat(intentos(id)).isZero();
        assertThat(bloqueadoHasta(id)).isNull();
    }

    @Test
    void alQuintoFalloLaContrasenaCorrectaDaElMismo401PorQuinceMinutos() throws Exception {
        Usuario coach = usuario("coach-cinco@test", Rol.COACH);
        int id = coach.getId();

        fallar(coach.getEmail(), 5);

        esperarLogin401(coach.getEmail(), PASSWORD);
        assertThat(intentos(id)).isZero();
        assertThat(Duration.between(Instant.now(), bloqueadoHasta(id)))
                .isBetween(Duration.ofMinutes(14), Duration.ofMinutes(15));
        // Estando bloqueada, otro fallo no cuenta.
        esperarLogin401(coach.getEmail(), "incorrecta-larga");
        assertThat(intentos(id)).isZero();
    }

    @Test
    void alVencerLosQuinceMinutosVuelveAEntrar() throws Exception {
        Usuario coach = usuario("coach-vence@test", Rol.COACH);
        fallar(coach.getEmail(), 5);
        esperarLogin401(coach.getEmail(), PASSWORD);

        bloqueadoHastaPorJdbc(coach.getId(), Instant.now().minusSeconds(1));

        login(coach.getEmail(), PASSWORD).andExpect(status().isOk());
        assertThat(bloqueadoHasta(coach.getId())).isNull();
    }

    @Test
    void unaSesionAbiertaSigueRenovandoDuranteElBloqueoAutomatico() throws Exception {
        Usuario coach = usuario("coach-sesion@test", Rol.COACH);
        String refreshToken = refreshTokenDeLaCookie(login(coach.getEmail(), PASSWORD).andExpect(status().isOk()));

        fallar(coach.getEmail(), 5);
        esperarLogin401(coach.getEmail(), PASSWORD);

        refresh(refreshToken).andExpect(status().isOk());
    }

    @Test
    void unEmailInexistenteOUnInactivoNoCuentanIntentos() throws Exception {
        Usuario inactivo = usuario("inactivo-bloqueo@test", Rol.COACH, false);

        fallar("nadie@test", 6);
        fallar(inactivo.getEmail(), 6);

        assertThat(intentos(inactivo.getId())).isZero();
        assertThat(bloqueadoHasta(inactivo.getId())).isNull();
    }

    // Bloqueo manual

    @Test
    void elBloqueoManualImpideElLoginYCierraLasSesiones() throws Exception {
        Usuario admin = usuario("admin-bloqueo@test", Rol.ADMIN);
        Usuario coach = usuario("coach-manual@test", Rol.COACH);
        int id = coach.getId();
        String refreshToken = refreshTokenDeLaCookie(login(coach.getEmail(), PASSWORD).andExpect(status().isOk()));

        accion(admin, id, "bloquear").andExpect(status().isNoContent());

        assertThat(bloqueoManual(id)).isTrue();
        esperarLogin401(coach.getEmail(), PASSWORD);
        refresh(refreshToken).andExpect(status().isUnauthorized());
    }

    @Test
    void unRefreshTokenEmitidoDespuesDelBloqueoManualTampocoRenueva() throws Exception {
        Usuario admin = usuario("admin-bloqueo-rotar@test", Rol.ADMIN);
        Usuario coach = usuario("coach-manual-rotar@test", Rol.COACH);
        int id = coach.getId();
        accion(admin, id, "bloquear").andExpect(status().isNoContent());

        String posterior = refreshTokenService.emitir(id);

        refresh(posterior).andExpect(status().isUnauthorized());
    }

    @Test
    void desbloquearLevantaElBloqueoManual() throws Exception {
        Usuario admin = usuario("admin-desbloqueo@test", Rol.ADMIN);
        Usuario coach = usuario("coach-desbloqueo@test", Rol.COACH);
        int id = coach.getId();
        accion(admin, id, "bloquear").andExpect(status().isNoContent());
        esperarLogin401(coach.getEmail(), PASSWORD);

        accion(admin, id, "desbloquear").andExpect(status().isNoContent());

        assertThat(bloqueoManual(id)).isFalse();
        login(coach.getEmail(), PASSWORD).andExpect(status().isOk());
    }

    @Test
    void desbloquearLevantaElBloqueoAutomatico() throws Exception {
        Usuario admin = usuario("admin-desbloqueo-auto@test", Rol.ADMIN);
        Usuario coach = usuario("coach-desbloqueo-auto@test", Rol.COACH);
        int id = coach.getId();
        fallar(coach.getEmail(), 5);
        esperarLogin401(coach.getEmail(), PASSWORD);

        accion(admin, id, "desbloquear").andExpect(status().isNoContent());

        assertThat(bloqueadoHasta(id)).isNull();
        assertThat(intentos(id)).isZero();
        login(coach.getEmail(), PASSWORD).andExpect(status().isOk());
    }

    @Test
    void unAdminNoPuedeBloquearseASiMismo() throws Exception {
        Usuario admin = usuario("admin-yo-mismo@test", Rol.ADMIN);

        accion(admin, admin.getId(), "bloquear")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("No podés bloquearte a vos mismo."));

        assertThat(bloqueoManual(admin.getId())).isFalse();
        login(admin.getEmail(), PASSWORD).andExpect(status().isOk());
    }

    @Test
    void bloquearODesbloquearUnUsuarioInexistenteDa404() throws Exception {
        Usuario admin = usuario("admin-404@test", Rol.ADMIN);

        accion(admin, 999999, "bloquear").andExpect(status().isNotFound());
        accion(admin, 999999, "desbloquear").andExpect(status().isNotFound());
    }
}
