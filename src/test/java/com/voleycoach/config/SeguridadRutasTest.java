package com.voleycoach.config;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;

import javax.crypto.spec.SecretKeySpec;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.test.web.servlet.ResultActions;

import com.voleycoach.model.Rol;
import com.voleycoach.model.Usuario;
import com.voleycoach.support.ApiTest;

// Sin login por formulario: ninguna ruta redirige a /login. La API pide token;
// la web (GET fuera de /api/** y /actuator/**) y GET /actuator/health son públicos.
class SeguridadRutasTest extends ApiTest {

    @Autowired
    JwtEncoder jwtEncoder;

    private void esperarProblema(ResultActions resultado, int estado) throws Exception {
        resultado.andExpect(status().is(estado))
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(estado));
    }

    @Test
    void sinTokenLaApiYElRestoDeActuatorDan401EnJson() throws Exception {
        for (String ruta : new String[] { "/api/yo", "/api/no-existe", "/actuator/info" }) {
            esperarProblema(mvc.perform(get(ruta)), 401);
        }
    }

    @Test
    void elEstadoDeLaAppEsPublico() throws Exception {
        mvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void laWebEsPublicaPeroUnPostFueraDeApiPideToken() throws Exception {
        mvc.perform(get("/login")).andExpect(status().isOk());
        mvc.perform(post("/login")).andExpect(status().isUnauthorized());
    }

    @Test
    void logoutDeSpringNoExisteNiRedirige() throws Exception {
        mvc.perform(post("/logout"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().doesNotExist("Location"));
    }

    @Test
    void tokenVencidoDa401() throws Exception {
        Usuario coach = usuario("coach-vencido@test", Rol.COACH);
        Instant hace20Minutos = Instant.now().minus(Duration.ofMinutes(20));
        String vencido = firmar(jwtEncoder, coach, hace20Minutos, hace20Minutos.plus(Duration.ofMinutes(15)));

        esperarProblema(mvc.perform(get("/api/yo").with(conToken(vencido))), 401);
    }

    @Test
    void tokenFirmadoConOtroSecretoDa401() throws Exception {
        Usuario coach = usuario("coach-otra-firma@test", Rol.COACH);
        JwtEncoder otroEncoder = NimbusJwtEncoder.withSecretKey(new SecretKeySpec(
                "otro-secreto-de-32-bytes-o-mas-para-hs256".getBytes(StandardCharsets.UTF_8), "HmacSHA256"))
                .algorithm(MacAlgorithm.HS256).build();
        Instant ahora = Instant.now();
        String malFirmado = firmar(otroEncoder, coach, ahora, ahora.plus(Duration.ofMinutes(15)));

        esperarProblema(mvc.perform(get("/api/yo").with(conToken(malFirmado))), 401);
    }

    @Test
    void httpBasicConCredencialesValidasDa401() throws Exception {
        Usuario coach = usuario("coach-basic@test", Rol.COACH);

        esperarProblema(mvc.perform(get("/api/yo").with(httpBasic(coach.getEmail(), PASSWORD))), 401);
    }

    // Con "debe cambiar la contraseña" en el token, todo lo que pide token da 403.
    @Test
    void conCambioDePasswordPendienteLaApiDa403() throws Exception {
        Usuario admin = usuario("admin-pendiente@test", Rol.ADMIN);
        admin.setDebeCambiarPassword(true);
        String token = loginService.emitirToken(admin.getId(), admin.getRol(), true);

        esperarProblema(mvc.perform(get("/api/yo").with(conToken(token))), 403);
    }

    private static String firmar(JwtEncoder encoder, Usuario usuario, Instant emitido, Instant vence) {
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(String.valueOf(usuario.getId()))
                .claim("rol", usuario.getRol().name())
                .issuedAt(emitido)
                .expiresAt(vence)
                .build();
        return encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();
    }
}
