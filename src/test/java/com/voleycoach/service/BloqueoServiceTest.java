package com.voleycoach.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.voleycoach.dto.CambiarPasswordRequest;
import com.voleycoach.model.Rol;
import com.voleycoach.model.Usuario;
import com.voleycoach.service.excepcion.DatosInvalidosException;
import com.voleycoach.support.ApiTest;

// Sin transacción de test: lo que importa es el commit real y el bloqueo de
// fila entre hilos. Limpia solo lo que crea, porque otros tests cuentan con una
// base limpia.
@Transactional(propagation = Propagation.NOT_SUPPORTED)
class BloqueoServiceTest extends ApiTest {

    @Autowired
    BloqueoService bloqueoService;

    @Autowired
    PasswordService passwordService;

    @Autowired
    JdbcTemplate jdbc;

    private final List<Integer> creados = new ArrayList<>();

    @AfterEach
    void limpiar() {
        for (int id : creados) {
            jdbc.update("DELETE FROM evento_auditoria WHERE afectado_id = ? OR actor_id = ?", id, id);
            jdbc.update("DELETE FROM refresh_token WHERE usuario_id = ?", id);
            jdbc.update("DELETE FROM usuario WHERE id = ?", id);
        }
    }

    private Usuario coach(String email) {
        Usuario coach = usuario(email, Rol.COACH);
        creados.add(coach.getId());
        return coach;
    }

    private int eventos(int usuarioId, String tipo) {
        return jdbc.queryForObject(
                "SELECT count(*) FROM evento_auditoria WHERE afectado_id = ? AND tipo = ?",
                Integer.class, usuarioId, tipo);
    }

    @Test
    void unLoginFallidoPorHttpDa401YElEventoQuedaGuardadoEnLaBase() throws Exception {
        Usuario coach = coach("coach-commit@test");

        mvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\": \"" + coach.getEmail() + "\", \"password\": \"incorrecta-larga\"}"))
                .andExpect(status().isUnauthorized());

        assertThat(eventos(coach.getId(), "LOGIN_FALLIDO")).isEqualTo(1);
        assertThat(jdbc.queryForObject(
                "SELECT intentos_fallidos FROM usuario WHERE id = ?", Integer.class, coach.getId())).isEqualTo(1);
    }

    @Test
    void cincoFallosSimultaneosDejanElUsuarioBloqueadoSinPerderIntentos() throws Exception {
        Usuario coach = coach("coach-simultaneo@test");
        int id = coach.getId();
        int hilos = 5;
        ExecutorService pool = Executors.newFixedThreadPool(hilos);
        try {
            CountDownLatch salida = new CountDownLatch(1);
            List<Future<?>> tareas = new ArrayList<>();
            for (int i = 0; i < hilos; i++) {
                tareas.add(pool.submit(() -> {
                    salida.await();
                    bloqueoService.registrarFallo(coach.getEmail());
                    return null;
                }));
            }
            salida.countDown();
            for (Future<?> tarea : tareas) {
                tarea.get(30, TimeUnit.SECONDS);
            }
        } finally {
            pool.shutdownNow();
        }

        Timestamp bloqueadoHasta = jdbc.queryForObject(
                "SELECT bloqueado_hasta FROM usuario WHERE id = ?", Timestamp.class, id);
        assertThat(bloqueadoHasta).isNotNull();
        assertThat(bloqueadoHasta.toInstant()).isAfter(Instant.now());
        assertThat(jdbc.queryForObject(
                "SELECT intentos_fallidos FROM usuario WHERE id = ?", Integer.class, id)).isZero();
        assertThat(eventos(id, "LOGIN_FALLIDO")).isEqualTo(5);
        assertThat(eventos(id, "BLOQUEO_AUTOMATICO")).isEqualTo(1);
    }

    @Test
    void unCambioDePasswordFallidoPorHttpDa400YElIntentoQuedaGuardadoEnLaBase() throws Exception {
        Usuario coach = coach("coach-cambio-commit@test");

        mvc.perform(post("/api/yo/password")
                .with(conCredenciales(coach))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"passwordActual\": \"incorrecta-larga\", \"passwordNueva\": \"clave-nueva-larga\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("La contraseña actual no es correcta."));

        assertThat(jdbc.queryForObject(
                "SELECT intentos_fallidos FROM usuario WHERE id = ?", Integer.class, coach.getId())).isEqualTo(1);
        assertThat(eventos(coach.getId(), "LOGIN_FALLIDO")).isZero();
        assertThat(eventos(coach.getId(), "BLOQUEO_AUTOMATICO")).isZero();
    }

    @Test
    void cincoCambiosDePasswordFallidosSimultaneosDejanElUsuarioBloqueadoSinPerderIntentos() throws Exception {
        Usuario coach = coach("coach-cambio-simultaneo@test");
        int id = coach.getId();
        int hilos = 5;
        ExecutorService pool = Executors.newFixedThreadPool(hilos);
        try {
            CountDownLatch salida = new CountDownLatch(1);
            List<Future<?>> tareas = new ArrayList<>();
            for (int i = 0; i < hilos; i++) {
                tareas.add(pool.submit(() -> {
                    salida.await();
                    assertThatThrownBy(() -> passwordService.cambiar(
                            id, new CambiarPasswordRequest("incorrecta-larga", "clave-nueva-larga")))
                            .isInstanceOf(DatosInvalidosException.class);
                    return null;
                }));
            }
            salida.countDown();
            for (Future<?> tarea : tareas) {
                tarea.get(30, TimeUnit.SECONDS);
            }
        } finally {
            pool.shutdownNow();
        }

        Timestamp bloqueadoHasta = jdbc.queryForObject(
                "SELECT bloqueado_hasta FROM usuario WHERE id = ?", Timestamp.class, id);
        assertThat(bloqueadoHasta).isNotNull();
        assertThat(bloqueadoHasta.toInstant()).isAfter(Instant.now());
        assertThat(jdbc.queryForObject(
                "SELECT intentos_fallidos FROM usuario WHERE id = ?", Integer.class, id)).isZero();
        assertThat(eventos(id, "BLOQUEO_AUTOMATICO")).isEqualTo(1);
        assertThat(eventos(id, "LOGIN_FALLIDO")).isZero();
    }
}
