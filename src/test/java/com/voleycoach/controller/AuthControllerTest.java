package com.voleycoach.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockCookie;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.ResultActions;

import com.jayway.jsonpath.JsonPath;
import com.voleycoach.model.RefreshToken;
import com.voleycoach.model.Rol;
import com.voleycoach.model.Usuario;
import com.voleycoach.repository.RefreshTokenRepository;
import com.voleycoach.service.RefreshTokenService;
import com.voleycoach.support.ApiTest;

import jakarta.persistence.EntityManager;

// POST /api/auth/login, /refresh y /logout.
class AuthControllerTest extends ApiTest {

    private static final String DETALLE_LOGIN_FALLIDO = "Incorrect email or password";

    @Autowired
    JwtDecoder jwtDecoder;

    @Autowired
    RefreshTokenRepository refreshTokens;

    @Autowired
    RefreshTokenService refreshTokenService;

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

    private ResultActions logout(String refreshToken) throws Exception {
        return mvc.perform(post("/api/auth/logout").cookie(conCookieRefresh(refreshToken)));
    }

    // Login correcto y el refresh token de su cookie.
    private String refreshTokenDelLogin(Usuario usuario) throws Exception {
        return refreshTokenDeLaCookie(login(usuario.getEmail(), PASSWORD).andExpect(status().isOk()));
    }

    private static String accessToken(ResultActions resultado) throws Exception {
        return JsonPath.read(resultado.andReturn().getResponse().getContentAsString(), "$.accessToken");
    }

    // El contexto de persistencia se comparte en un test transaccional: se
    // vuelca antes de tocar la base por JDBC y se limpia después.
    private void cambiarPorJdbc(String sql, Instant valor, String refreshToken) {
        entityManager.flush();
        jdbc.update(sql, Timestamp.from(valor), RefreshTokenService.hash(refreshToken));
        entityManager.clear();
    }

    // Simula que el token se reemplazó hace ese tiempo.
    private void reemplazadoHace(String refreshToken, Duration hace) {
        cambiarPorJdbc("UPDATE refresh_token SET reemplazado_en = ? WHERE token_hash = ?",
                Instant.now().minus(hace), refreshToken);
    }

    private RefreshToken guardado(String refreshToken) {
        return refreshTokens.findByTokenHash(RefreshTokenService.hash(refreshToken)).orElseThrow();
    }

    // Atributos de la cookie de sesión.
    private static void esperarCookieNueva(ResultActions resultado) {
        MockCookie cookie = (MockCookie) cookieRefresh(resultado);
        assertThat(cookie.getValue()).isNotBlank();
        assertThat(cookie.isHttpOnly()).isTrue();
        assertThat(cookie.getSecure()).isTrue();
        assertThat(cookie.getSameSite()).isEqualTo("Strict");
        assertThat(cookie.getPath()).isEqualTo("/api/auth");
        assertThat(cookie.getMaxAge()).isEqualTo(2592000);
    }

    // Cookie borrada: vacía, Max-Age=0 y la misma ruta.
    private static void esperarCookieBorrada(ResultActions resultado) {
        MockCookie cookie = (MockCookie) cookieRefresh(resultado);
        assertThat(cookie.getValue()).isEmpty();
        assertThat(cookie.getMaxAge()).isZero();
        assertThat(cookie.getPath()).isEqualTo("/api/auth");
        assertThat(cookie.isHttpOnly()).isTrue();
        assertThat(cookie.getSecure()).isTrue();
        assertThat(cookie.getSameSite()).isEqualTo("Strict");
    }

    private void esperar401EnJson(ResultActions resultado) throws Exception {
        resultado.andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(401));
    }

    private void esperar401DeRefresh(ResultActions resultado) throws Exception {
        esperar401EnJson(resultado.andExpect(jsonPath("$.detail").value("Invalid refresh token")));
        esperarCookieBorrada(resultado);
    }

    // Login

    @Test
    void loginCorrectoDevuelveElCuerpoSinRefreshTokenYLaCookieConSusAtributos() throws Exception {
        Usuario coach = usuario("coach-login@test", Rol.COACH);

        ResultActions resultado = login(coach.getEmail(), PASSWORD)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tipo").value("Bearer"))
                .andExpect(jsonPath("$.expiraEn").value(900))
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.refreshToken").doesNotExist());

        esperarCookieNueva(resultado);
    }

    @Test
    void elTokenDelLoginDura15MinutosYTraeIdYRolSinElClaimDeCambioDePassword() throws Exception {
        Usuario coach = usuario("coach-claims@test", Rol.COACH);

        Jwt token = jwtDecoder.decode(accessToken(login(coach.getEmail(), PASSWORD)));

        assertThat(token.getSubject()).isEqualTo(String.valueOf(coach.getId()));
        assertThat(token.getClaimAsString("rol")).isEqualTo("COACH");
        assertThat(token.getClaims()).doesNotContainKey("debeCambiarPassword");
        assertThat(Duration.between(token.getIssuedAt(), token.getExpiresAt())).isEqualTo(Duration.ofMinutes(15));
    }

    @Test
    void siDebeCambiarLaPasswordElTokenLoDiceEnUnClaim() throws Exception {
        Usuario admin = usuario("admin-claim@test", Rol.ADMIN);
        admin.setDebeCambiarPassword(true);

        Jwt token = jwtDecoder.decode(accessToken(login(admin.getEmail(), PASSWORD)));

        assertThat(token.getClaimAsBoolean("debeCambiarPassword")).isTrue();
    }

    @Test
    void elEmailDelLoginNoDistingueMayusculasNiEspacios() throws Exception {
        Usuario coach = usuario("coach-mayus@test", Rol.COACH);

        Jwt token = jwtDecoder.decode(accessToken(
                login("  " + coach.getEmail().toUpperCase() + " ", PASSWORD).andExpect(status().isOk())));

        assertThat(token.getSubject()).isEqualTo(String.valueOf(coach.getId()));
    }

    @Test
    void elTokenDelLoginAutenticaEnLaApi() throws Exception {
        Usuario coach = usuario("coach-api@test", Rol.COACH);

        mvc.perform(get("/api/yo").with(conToken(accessToken(login(coach.getEmail(), PASSWORD)))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(coach.getId()))
                .andExpect(jsonPath("$.rol").value("COACH"));
    }

    @Test
    void contrasenaIncorrectaEmailInexistenteEInactivoDanElMismo401() throws Exception {
        Usuario coach = usuario("coach-mala@test", Rol.COACH);
        Usuario inactivo = usuario("inactivo-login@test", Rol.COACH, false);

        for (ResultActions resultado : List.of(
                login(coach.getEmail(), "incorrecta"),
                login("nadie@test", PASSWORD),
                login(inactivo.getEmail(), PASSWORD))) {
            esperar401EnJson(resultado.andExpect(jsonPath("$.detail").value(DETALLE_LOGIN_FALLIDO)));
        }
    }

    @Test
    void loginConCamposVaciosDa400() throws Exception {
        for (String cuerpo : new String[] {
                "{\"email\": \"\", \"password\": \"x\"}",
                "{\"email\": \"a@test\", \"password\": \"  \"}",
                "{}" }) {
            mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(cuerpo))
                    .andExpect(status().isBadRequest())
                    .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
        }
    }

    @Test
    void loginConContrasenaDeSoloEspaciosDa400ConDetalleEnEspanol() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\": \"a@test\", \"password\": \"   \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Please check the fields: some data is missing or invalid."));
    }

    // Refresh token

    @Test
    void enLaBaseSoloQuedaElHashYVenceA30Dias() throws Exception {
        Usuario coach = usuario("coach-hash@test", Rol.COACH);

        String valor = refreshTokenDelLogin(coach);

        assertThat(refreshTokens.findByUsuarioId(coach.getId())).singleElement().satisfies(token -> {
            assertThat(token.getTokenHash()).isEqualTo(RefreshTokenService.hash(valor)).isNotEqualTo(valor);
            assertThat(token.getReemplazadoEn()).isNull();
            assertThat(token.getRevocadoEn()).isNull();
            assertThat(Duration.between(token.getCreadoEn(), token.getVenceEn())).isEqualTo(Duration.ofDays(30));
        });
    }

    @Test
    void refreshDevuelveUnParNuevoCuyoAccessTokenSirve() throws Exception {
        Usuario coach = usuario("coach-refresh@test", Rol.COACH);
        String viejo = refreshTokenDelLogin(coach);

        ResultActions resultado = refresh(viejo)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tipo").value("Bearer"))
                .andExpect(jsonPath("$.expiraEn").value(900))
                .andExpect(jsonPath("$.refreshToken").doesNotExist());

        esperarCookieNueva(resultado);
        assertThat(refreshTokenDeLaCookie(resultado)).isNotEqualTo(viejo);
        mvc.perform(get("/api/yo").with(conToken(accessToken(resultado))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(coach.getId()));
    }

    @Test
    void elReemplazadoHaceMenosDe60SegundosDevuelveOtroParYLasDemasSesionesSiguenVivas() throws Exception {
        Usuario coach = usuario("coach-margen@test", Rol.COACH);
        String sesionA = refreshTokenDelLogin(coach);
        String sesionB = refreshTokenDelLogin(coach);
        String nuevoA = refreshTokenDeLaCookie(refresh(sesionA).andExpect(status().isOk()));
        reemplazadoHace(sesionA, Duration.ofSeconds(30));

        String otroA = refreshTokenDeLaCookie(refresh(sesionA).andExpect(status().isOk()));

        assertThat(otroA).isNotEqualTo(nuevoA).isNotEqualTo(sesionA);
        refresh(nuevoA).andExpect(status().isOk());
        refresh(sesionB).andExpect(status().isOk());
    }

    @Test
    void reusarDentroDelMargenNoLoExtiende() throws Exception {
        Usuario coach = usuario("coach-extiende@test", Rol.COACH);
        String sesion = refreshTokenDelLogin(coach);
        refresh(sesion).andExpect(status().isOk());
        reemplazadoHace(sesion, Duration.ofSeconds(30));
        Instant reemplazado = guardado(sesion).getReemplazadoEn();

        refresh(sesion).andExpect(status().isOk());

        assertThat(guardado(sesion).getReemplazadoEn()).isEqualTo(reemplazado);
    }

    @Test
    void pasadoElMargenDa401BorraLaCookieYCierraTodasLasSesiones() throws Exception {
        Usuario coach = usuario("coach-reuso@test", Rol.COACH);
        String sesionA = refreshTokenDelLogin(coach);
        String sesionB = refreshTokenDelLogin(coach);
        String nuevoA = refreshTokenDeLaCookie(refresh(sesionA).andExpect(status().isOk()));
        reemplazadoHace(sesionA, Duration.ofSeconds(61));

        esperar401DeRefresh(refresh(sesionA));

        assertThat(refreshTokens.findByUsuarioId(coach.getId())).hasSize(3)
                .allMatch(token -> token.getRevocadoEn() != null);
        esperar401DeRefresh(refresh(nuevoA));
        esperar401DeRefresh(refresh(sesionB));
    }

    @Test
    void trasCerrarseTodasUnTokenReemplazadoHaceMenosDe60SegundosNoSirve() throws Exception {
        Usuario coach = usuario("coach-revive@test", Rol.COACH);
        String sesionA = refreshTokenDelLogin(coach);
        String sesionB = refreshTokenDelLogin(coach);
        // B queda reemplazado recién, dentro del margen.
        refresh(sesionB).andExpect(status().isOk());
        // A se reutiliza pasado el margen: se cierran todas las sesiones.
        refresh(sesionA).andExpect(status().isOk());
        reemplazadoHace(sesionA, Duration.ofSeconds(61));
        refresh(sesionA).andExpect(status().isUnauthorized());

        // B sigue dentro de sus 60 segundos, pero la sesión ya está cerrada.
        esperar401DeRefresh(refresh(sesionB));
    }

    @Test
    void unTokenCerradoConLogoutDa401YNoCierraLasOtrasSesiones() throws Exception {
        Usuario coach = usuario("coach-logout-otras@test", Rol.COACH);
        String sesionA = refreshTokenDelLogin(coach);
        String sesionB = refreshTokenDelLogin(coach);
        logout(sesionA).andExpect(status().isNoContent());

        esperar401DeRefresh(refresh(sesionA));

        refresh(sesionB).andExpect(status().isOk());
    }

    @Test
    void refreshTokenVencidoDa401() throws Exception {
        Usuario coach = usuario("coach-vencido@test", Rol.COACH);
        String valor = refreshTokenDelLogin(coach);
        cambiarPorJdbc("UPDATE refresh_token SET vence_en = ? WHERE token_hash = ?",
                Instant.now().minus(Duration.ofDays(1)), valor);

        esperar401DeRefresh(refresh(valor));
    }

    @Test
    void refreshTokenInexistenteDa401() throws Exception {
        esperar401DeRefresh(refresh("no-existe"));
    }

    @Test
    void refreshSinCookieDa401YBorraLaCookie() throws Exception {
        esperar401DeRefresh(mvc.perform(post("/api/auth/refresh")));
    }

    @Test
    void refreshTokenDeUsuarioInactivoDa401() throws Exception {
        Usuario inactivo = usuario("inactivo-refresh@test", Rol.COACH, false);
        String valor = refreshTokenService.emitir(inactivo.getId());

        esperar401DeRefresh(refresh(valor));
    }

    // Logout

    @Test
    void logoutConCookieDa204BorraLaCookieYRevocaElToken() throws Exception {
        String valor = refreshTokenDelLogin(usuario("coach-logout@test", Rol.COACH));

        ResultActions resultado = logout(valor)
                .andExpect(status().isNoContent())
                .andExpect(content().string(""));

        esperarCookieBorrada(resultado);
        assertThat(guardado(valor).getRevocadoEn()).isNotNull();
        esperar401DeRefresh(refresh(valor));
    }

    @Test
    void logoutSinCookieOConTokenInexistenteDa204YBorraLaCookie() throws Exception {
        esperarCookieBorrada(mvc.perform(post("/api/auth/logout")).andExpect(status().isNoContent()));
        esperarCookieBorrada(logout("no-existe").andExpect(status().isNoContent()));
    }
}
