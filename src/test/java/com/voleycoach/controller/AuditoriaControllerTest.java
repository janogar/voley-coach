package com.voleycoach.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

import com.jayway.jsonpath.JsonPath;
import com.voleycoach.model.Rol;
import com.voleycoach.model.Usuario;
import com.voleycoach.support.ApiTest;

// GET /api/auditoria: los 6 eventos, su orden y que no filtran datos personales.
class AuditoriaControllerTest extends ApiTest {

    private ResultActions login(String email, String password) throws Exception {
        return mvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\": \"" + email + "\", \"password\": \"" + password + "\"}"));
    }

    private static Integer entero(Object valor) {
        return valor == null ? null : ((Number) valor).intValue();
    }

    @Test
    void cadaEventoQuedaConSuTipoActorYAfectadoEnOrdenDelMasNuevoAlMasViejo() throws Exception {
        Usuario admin = usuario("admin-auditoria@test", Rol.ADMIN);
        Usuario coach = usuario("coach-auditoria@test", Rol.COACH);
        int adminId = admin.getId();
        int coachId = coach.getId();

        // 5 fallos: 5 LOGIN_FALLIDO y, tras el quinto, BLOQUEO_AUTOMATICO.
        for (int i = 0; i < 5; i++) {
            login(coach.getEmail(), "incorrecta-larga").andExpect(status().isUnauthorized());
        }
        mvc.perform(post("/api/usuarios/" + coachId + "/bloquear").with(conCredenciales(admin)))
                .andExpect(status().isNoContent());
        mvc.perform(post("/api/usuarios/" + coachId + "/desbloquear").with(conCredenciales(admin)))
                .andExpect(status().isNoContent());
        mvc.perform(post("/api/usuarios/" + coachId + "/reset-password")
                .with(conCredenciales(admin))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"password\": \"temporal-larga-1\"}"))
                .andExpect(status().isNoContent());
        ResultActions alta = mvc.perform(post("/api/usuarios")
                .with(conCredenciales(admin))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"nombre\": \"Ana\", \"apellido\": \"Pérez\", \"email\": \"nueva-aud@test.com\","
                        + " \"password\": \"temporal-larga-1\"}"))
                .andExpect(status().isCreated());
        int nuevoId = JsonPath.read(alta.andReturn().getResponse().getContentAsString(), "$.id");

        String cuerpo = mvc.perform(get("/api/auditoria").with(conCredenciales(admin)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        List<Map<String, Object>> eventos = JsonPath.read(cuerpo, "$");

        assertThat(eventos).extracting(e -> e.get("tipo")).containsExactly(
                "ALTA_USUARIO", "RESET_PASSWORD", "DESBLOQUEO", "BLOQUEO_MANUAL", "BLOQUEO_AUTOMATICO",
                "LOGIN_FALLIDO", "LOGIN_FALLIDO", "LOGIN_FALLIDO", "LOGIN_FALLIDO", "LOGIN_FALLIDO");
        assertThat(entero(eventos.get(0).get("actorId"))).isEqualTo(adminId);
        assertThat(entero(eventos.get(0).get("afectadoId"))).isEqualTo(nuevoId);
        for (int i : new int[] { 1, 2, 3 }) {
            assertThat(entero(eventos.get(i).get("actorId"))).isEqualTo(adminId);
            assertThat(entero(eventos.get(i).get("afectadoId"))).isEqualTo(coachId);
        }
        // Los del sistema no tienen actor.
        for (int i = 4; i < eventos.size(); i++) {
            assertThat(eventos.get(i).get("actorId")).isNull();
            assertThat(entero(eventos.get(i).get("afectadoId"))).isEqualTo(coachId);
        }
        // Sin emails ni nombres.
        for (Map<String, Object> evento : eventos) {
            assertThat(evento.get("fecha")).isNotNull();
            Object detalle = evento.get("detalle");
            if (detalle != null) {
                assertThat(detalle.toString()).doesNotContain("@", "Ana", "Nombre de prueba", "test");
            }
        }
        assertThat(cuerpo).doesNotContain("@");
    }

    @Test
    void unLoginFallidoDeUnEmailInexistenteOInactivoNoSeAudita() throws Exception {
        Usuario admin = usuario("admin-auditoria-vacia@test", Rol.ADMIN);
        Usuario inactivo = usuario("inactivo-auditoria@test", Rol.COACH, false);

        login("nadie@test", "incorrecta-larga").andExpect(status().isUnauthorized());
        login(inactivo.getEmail(), "incorrecta-larga").andExpect(status().isUnauthorized());

        mvc.perform(get("/api/auditoria").with(conCredenciales(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }
}
