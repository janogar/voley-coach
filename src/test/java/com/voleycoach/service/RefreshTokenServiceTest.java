package com.voleycoach.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.scheduling.config.CronTask;
import org.springframework.scheduling.config.ScheduledTask;
import org.springframework.scheduling.config.ScheduledTaskHolder;
import org.springframework.scheduling.support.SimpleTriggerContext;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import com.voleycoach.dto.ResetPasswordRequest;
import com.voleycoach.model.Rol;
import com.voleycoach.model.Usuario;
import com.voleycoach.repository.RefreshTokenRepository;
import com.voleycoach.service.RefreshTokenService.Rotacion;
import com.voleycoach.support.ApiTest;

// Sin transacción de test: lo que importa es el commit real y el bloqueo de
// fila entre hilos. Limpia solo lo que crea, porque otros tests cuentan con una
// base limpia.
@Transactional(propagation = Propagation.NOT_SUPPORTED)
class RefreshTokenServiceTest extends ApiTest {

    @Autowired
    RefreshTokenService refreshTokenService;

    @Autowired
    RefreshTokenRepository refreshTokenRepository;

    @Autowired
    ScheduledTaskHolder scheduledTaskHolder;

    @Autowired
    PasswordService passwordService;

    @Autowired
    PlatformTransactionManager transactionManager;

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

    private Usuario crear(String email, Rol rol) {
        Usuario usuario = usuario(email, rol);
        creados.add(usuario.getId());
        return usuario;
    }

    private int tokens(int usuarioId) {
        return jdbc.queryForObject(
                "SELECT count(*) FROM refresh_token WHERE usuario_id = ?", Integer.class, usuarioId);
    }

    private boolean existeToken(String valor) {
        Integer cantidad = jdbc.queryForObject(
                "SELECT count(*) FROM refresh_token WHERE token_hash = ?",
                Integer.class, RefreshTokenService.hash(valor));
        return cantidad != null && cantidad == 1;
    }

    // pg_locks y no pg_stat_activity: esta última queda cacheada dentro de una
    // transacción y no mostraría al otro hilo esperando.
    private void esperarQueAlguienEsteTrabado() throws InterruptedException {
        long limite = System.nanoTime() + TimeUnit.SECONDS.toNanos(10);
        while (System.nanoTime() < limite) {
            Integer esperando = jdbc.queryForObject(
                    "SELECT count(*) FROM pg_locks WHERE NOT granted", Integer.class);
            if (esperando != null && esperando > 0) {
                return;
            }
            Thread.sleep(20);
        }
        throw new AssertionError("El reseteo no llegó a quedar esperando un bloqueo en 10 segundos");
    }

    @Test
    void unaRenovacionEnCursoNoDejaUnaSesionVivaTrasElReseteo() throws Exception {
        Usuario admin = crear("admin-rotar@test", Rol.ADMIN);
        Usuario coach = crear("coach-rotar@test", Rol.COACH);
        String valor = refreshTokenService.emitir(coach.getId());
        ExecutorService pool = Executors.newSingleThreadExecutor();
        try {
            Future<?> reseteo;
            Rotacion rotacion;
            TransactionTemplate tx = new TransactionTemplate(transactionManager);
            // La transacción queda abierta, con el token nuevo sin confirmar,
            // mientras el reseteo intenta cerrar todas las sesiones.
            var estado = transactionManager.getTransaction(tx);
            try {
                rotacion = refreshTokenService.rotar(valor).orElseThrow();
                reseteo = pool.submit(() -> {
                    passwordService.resetear(admin.getId(), coach.getId(),
                            new ResetPasswordRequest("clave-reseteada-larga"));
                    return null;
                });
                esperarQueAlguienEsteTrabado();
                transactionManager.commit(estado);
            } catch (RuntimeException | InterruptedException | Error e) {
                if (!estado.isCompleted()) {
                    transactionManager.rollback(estado);
                }
                throw e;
            }
            reseteo.get(30, TimeUnit.SECONDS);

            assertThat(refreshTokenService.rotar(rotacion.refreshToken())).isEmpty();
        } finally {
            pool.shutdownNow();
        }
    }

    @Test
    void abrirConLaContrasenaViejaTrasUnReseteoDaVacioYNoDejaTokens() {
        Usuario admin = crear("admin-abrir@test", Rol.ADMIN);
        Usuario coach = crear("coach-abrir@test", Rol.COACH);
        passwordService.resetear(admin.getId(), coach.getId(), new ResetPasswordRequest("clave-reseteada-larga"));

        assertThat(refreshTokenService.abrir(coach.getId(), PASSWORD)).isEmpty();
        assertThat(tokens(coach.getId())).isZero();
        assertThat(refreshTokenService.abrir(coach.getId(), "clave-reseteada-larga")).isPresent();
        assertThat(tokens(coach.getId())).isEqualTo(1);
    }

    @Test
    void abrirConBloqueoManualDaVacio() {
        Usuario coach = crear("coach-bloqueado@test", Rol.COACH);
        jdbc.update("UPDATE usuario SET bloqueo_manual = true WHERE id = ?", coach.getId());

        assertThat(refreshTokenService.abrir(coach.getId(), PASSWORD)).isEmpty();
        assertThat(tokens(coach.getId())).isZero();
    }

    @Test
    void limpiarBorraVencidosYRevocadosYConservaVigentesYReemplazadosVigentes() {
        Usuario coach = crear("coach-limpiar@test", Rol.COACH);
        Instant ahora = Instant.now();

        String vencido = refreshTokenService.emitir(coach.getId());
        jdbc.update("UPDATE refresh_token SET vence_en = ? WHERE token_hash = ?",
                Timestamp.from(ahora.minusSeconds(10)), RefreshTokenService.hash(vencido));

        String revocado = refreshTokenService.emitir(coach.getId());
        refreshTokenService.revocar(revocado);

        String reemplazadoVencido = refreshTokenService.emitir(coach.getId());
        jdbc.update("UPDATE refresh_token SET reemplazado_en = ?, vence_en = ? WHERE token_hash = ?",
                Timestamp.from(ahora.minusSeconds(120)),
                Timestamp.from(ahora.minusSeconds(10)),
                RefreshTokenService.hash(reemplazadoVencido));

        String reemplazadoVigente = refreshTokenService.emitir(coach.getId());
        String activoVigente = refreshTokenService.rotar(reemplazadoVigente).orElseThrow().refreshToken();
        jdbc.update("UPDATE refresh_token SET reemplazado_en = ? WHERE token_hash = ?",
                Timestamp.from(ahora.minusSeconds(120)), RefreshTokenService.hash(reemplazadoVigente));

        int borrados = refreshTokenService.limpiarVencidosORevocados();

        assertThat(borrados).isEqualTo(3);
        assertThat(existeToken(vencido)).isFalse();
        assertThat(existeToken(revocado)).isFalse();
        assertThat(existeToken(reemplazadoVencido)).isFalse();
        assertThat(existeToken(reemplazadoVigente)).isTrue();
        assertThat(existeToken(activoVigente)).isTrue();

        assertThat(refreshTokenService.limpiarVencidosORevocados()).isZero();

        // El reemplazado vigente sigue sirviendo para detectar reutilización.
        assertThat(refreshTokenService.rotar(reemplazadoVigente)).isEmpty();
        assertThat(refreshTokenService.limpiarVencidosORevocados()).isEqualTo(2);
    }

    @Test
    void limpiarBorraTokenEnElInstanteExactoDeVencimiento() {
        Usuario coach = crear("coach-borde@test", Rol.COACH);
        Instant instante = Instant.now().truncatedTo(ChronoUnit.MICROS);

        String enElBorde = refreshTokenService.emitir(coach.getId());
        String despues = refreshTokenService.emitir(coach.getId());
        jdbc.update("UPDATE refresh_token SET vence_en = ? WHERE token_hash = ?",
                Timestamp.from(instante), RefreshTokenService.hash(enElBorde));
        jdbc.update("UPDATE refresh_token SET vence_en = ? WHERE token_hash = ?",
                Timestamp.from(instante.plusSeconds(1)), RefreshTokenService.hash(despues));

        Integer borrados = new TransactionTemplate(transactionManager)
                .execute(estado -> refreshTokenRepository.borrarVencidosORevocados(instante));

        assertThat(borrados).isEqualTo(1);
        assertThat(existeToken(enElBorde)).isFalse();
        assertThat(existeToken(despues)).isTrue();
    }

    @Test
    void limpiezaProgramadaALasCuatroHoraArgentinaConSchedulingActivo() throws Exception {
        Scheduled anotacion = RefreshTokenService.class
                .getMethod("limpiarVencidosORevocados")
                .getAnnotation(Scheduled.class);
        assertThat(anotacion).isNotNull();
        assertThat(anotacion.cron()).isEqualTo("0 0 4 * * *");
        assertThat(anotacion.zone()).isEqualTo("America/Argentina/Buenos_Aires");

        CronTask tarea = scheduledTaskHolder.getScheduledTasks().stream()
                .map(ScheduledTask::getTask)
                .filter(CronTask.class::isInstance)
                .map(CronTask.class::cast)
                .filter(t -> t.toString().equals(RefreshTokenService.class.getName() + ".limpiarVencidosORevocados"))
                .findFirst()
                .orElseThrow(() -> new AssertionError("No se registró la tarea programada de limpieza"));

        assertThat(tarea.getExpression()).isEqualTo("0 0 4 * * *");

        Instant antes = Instant.parse("2026-06-15T06:59:00Z");
        Instant enPunto = Instant.parse("2026-06-15T07:00:00Z");
        assertThat(tarea.getTrigger().nextExecution(
                new SimpleTriggerContext(Clock.fixed(antes, ZoneOffset.UTC))))
                .isEqualTo(enPunto);
        assertThat(tarea.getTrigger().nextExecution(
                new SimpleTriggerContext(Clock.fixed(enPunto, ZoneOffset.UTC))))
                .isEqualTo(Instant.parse("2026-06-16T07:00:00Z"));
    }
}
