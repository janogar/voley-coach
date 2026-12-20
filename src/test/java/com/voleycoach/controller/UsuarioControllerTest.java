package com.voleycoach.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItems;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.jayway.jsonpath.JsonPath;
import com.voleycoach.model.Rol;
import com.voleycoach.model.Usuario;
import com.voleycoach.support.ApiTest;

// POST y GET /api/usuarios, y quién puede usar los endpoints de administrador.
class UsuarioControllerTest extends ApiTest {

    @Autowired
    JwtDecoder jwtDecoder;

    private ResultActions alta(Usuario admin, String nombre, String apellido, String email, String password)
            throws Exception {
        return mvc.perform(post("/api/usuarios")
                .with(conCredenciales(admin))
                .contentType(MediaType.APPLICATION_JSON)
                .content(cuerpo(nombre, apellido, email, password)));
    }

    private static String cuerpo(String nombre, String apellido, String email, String password) {
        return "{\"nombre\": \"" + nombre + "\", \"apellido\": \"" + apellido + "\", \"email\": \"" + email
                + "\", \"password\": \"" + password + "\"}";
    }

    private ResultActions login(String email, String password) throws Exception {
        return mvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\": \"" + email + "\", \"password\": \"" + password + "\"}"));
    }

    @Test
    void elAltaCreaUnCoachConPasswordTemporalQuePuedeIniciarSesion() throws Exception {
        Usuario admin = usuario("admin-alta@test", Rol.ADMIN);

        ResultActions resultado = alta(admin, " Ana ", " Pérez ", " Nueva@Test.com ", "temporal-larga-1")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.rol").value("COACH"))
                .andExpect(jsonPath("$.nombre").value("Ana"))
                .andExpect(jsonPath("$.apellido").value("Pérez"))
                .andExpect(jsonPath("$.email").value("nueva@test.com"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.password").doesNotExist());
        int id = JsonPath.read(resultado.andReturn().getResponse().getContentAsString(), "$.id");

        Usuario creado = usuarios.findById(id).orElseThrow();
        assertThat(creado.getRol()).isEqualTo(Rol.COACH);
        assertThat(creado.isActivo()).isTrue();
        assertThat(creado.isDebeCambiarPassword()).isTrue();
        assertThat(creado.getPasswordHash()).isNotEqualTo("temporal-larga-1");
        ResultActions entrada = login("nueva@test.com", "temporal-larga-1").andExpect(status().isOk());
        Jwt token = jwtDecoder.decode(
                JsonPath.read(entrada.andReturn().getResponse().getContentAsString(), "$.accessToken"));
        assertThat(token.getClaimAsBoolean("debeCambiarPassword")).isTrue();
    }

    @Test
    void unEmailRepetidoConOtrasMayusculasYEspaciosDa409() throws Exception {
        Usuario admin = usuario("admin-repetido@test", Rol.ADMIN);
        usuario("repetido@test.com", Rol.COACH);
        long antes = usuarios.count();

        alta(admin, "Ana", "Pérez", "  REPETIDO@Test.com ", "temporal-larga-1")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("A user with that email already exists."));

        assertThat(usuarios.count()).isEqualTo(antes);
    }

    @Test
    void conDatosInvalidosDa400YNoCreaNada() throws Exception {
        Usuario admin = usuario("admin-invalido@test", Rol.ADMIN);
        long antes = usuarios.count();

        for (String[] datos : new String[][] {
                { "Ana", "Pérez", "no-es-un-email", "temporal-larga-1" },
                { "", "Pérez", "valido@test.com", "temporal-larga-1" },
                { "Ana", "  ", "valido@test.com", "temporal-larga-1" },
                { "Ana", "Pérez", "valido@test.com", "corta" },
                { "Ana", "Pérez", "valido@test.com", "ñ".repeat(40) } }) {
            alta(admin, datos[0], datos[1], datos[2], datos[3]).andExpect(status().isBadRequest());
        }
        mvc.perform(post("/api/usuarios")
                .with(conCredenciales(admin))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"nombre\": \"Ana\", \"apellido\": \"Pérez\", \"email\": \"valido@test.com\"}"))
                .andExpect(status().isBadRequest());

        assertThat(usuarios.count()).isEqualTo(antes);
    }

    @Test
    void laListaTraeTodasLasCuentasSinElHash() throws Exception {
        Usuario admin = usuario("admin-lista@test", Rol.ADMIN);
        usuario("coach-lista@test", Rol.COACH);
        usuario("inactivo-lista@test", Rol.COACH, false);

        mvc.perform(get("/api/usuarios").with(conCredenciales(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].email",
                        hasItems("admin-lista@test", "coach-lista@test", "inactivo-lista@test")))
                .andExpect(jsonPath("$[*].passwordHash").isEmpty())
                .andExpect(jsonPath("$[*].password").isEmpty());
    }

    // Los 6 endpoints de administrador.
    private List<MockHttpServletRequestBuilder> endpointsDeAdministrador() {
        return List.of(
                post("/api/usuarios").contentType(MediaType.APPLICATION_JSON)
                        .content(cuerpo("Ana", "Pérez", "intruso@test.com", "temporal-larga-1")),
                get("/api/usuarios"),
                post("/api/usuarios/1/reset-password").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\": \"temporal-larga-1\"}"),
                post("/api/usuarios/1/bloquear"),
                post("/api/usuarios/1/desbloquear"),
                get("/api/auditoria"));
    }

    @Test
    void unCoachRecibe403EnTodosLosEndpointsDeAdministrador() throws Exception {
        Usuario coach = usuario("coach-intruso@test", Rol.COACH);
        long antes = usuarios.count();

        for (MockHttpServletRequestBuilder endpoint : endpointsDeAdministrador()) {
            mvc.perform(endpoint.with(conCredenciales(coach))).andExpect(status().isForbidden());
        }

        assertThat(usuarios.count()).isEqualTo(antes);
    }

    @Test
    void unAdminConLaPasswordPendienteRecibe403EnTodosLosEndpointsDeAdministrador() throws Exception {
        Usuario admin = usuario("admin-pendiente-api@test", Rol.ADMIN);
        admin.setDebeCambiarPassword(true);
        long antes = usuarios.count();

        for (MockHttpServletRequestBuilder endpoint : endpointsDeAdministrador()) {
            mvc.perform(endpoint.with(conCredenciales(admin))).andExpect(status().isForbidden());
        }

        assertThat(usuarios.count()).isEqualTo(antes);
    }

    @Test
    void sinTokenLosEndpointsDeAdministradorDan401() throws Exception {
        for (MockHttpServletRequestBuilder endpoint : endpointsDeAdministrador()) {
            mvc.perform(endpoint).andExpect(status().isUnauthorized());
        }
    }
}
