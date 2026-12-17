package com.voleycoach.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;

import com.voleycoach.model.Rol;
import com.voleycoach.model.Usuario;
import com.voleycoach.support.ApiTest;

// Credenciales incorrectas, usuario inactivo y tokens inválidos: AuthControllerTest y SeguridadRutasTest.
class YoControllerTest extends ApiTest {

    @Test
    void devuelveLosDatosDelUsuarioAutenticadoSinElHash() throws Exception {
        Usuario coach = usuario("coach-yo@test", Rol.COACH);

        mvc.perform(get("/api/yo").with(conCredenciales(coach)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(coach.getId()))
                .andExpect(jsonPath("$.nombre").value(coach.getNombre()))
                .andExpect(jsonPath("$.email").value("coach-yo@test"))
                .andExpect(jsonPath("$.rol").value("COACH"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.password").doesNotExist());
    }
}
