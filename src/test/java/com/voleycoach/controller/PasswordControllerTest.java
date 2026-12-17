package com.voleycoach.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import com.jayway.jsonpath.JsonPath;
import com.voleycoach.model.Rol;
import com.voleycoach.model.Usuario;
import com.voleycoach.support.ApiTest;

// POST /api/yo/password (cambio propio) y POST /api/usuarios/{id}/reset-password.
class PasswordControllerTest extends ApiTest {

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
                .andExpect(jsonPath("$.detail").value("La contraseña actual no es correcta."));

        assertThat(hash(id)).isEqualTo(hashAntes);
        refresh(refreshToken).andExpect(status().isOk());
        login(coach.getEmail(), PASSWORD).andExpect(status().isOk());
        // No cuenta como intento fallido de login.
        assertThat(usuarios.findById(id).orElseThrow().getIntentosFallidos()).isZero();

        // Más de 72 bytes: mismo 400, no un 500.
        String larga = "ñ".repeat(40);
        cambiar(conCredenciales(coach), larga, "clave-nueva-larga")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("La contraseña actual no es correcta."));
        assertThat(usuarios.findById(id).orElseThrow().getIntentosFallidos()).isZero();
        // Este login sí cuenta como intento fallido: va después de las aserciones de intentos.
        login(coach.getEmail(), larga).andExpect(status().isUnauthorized());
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
