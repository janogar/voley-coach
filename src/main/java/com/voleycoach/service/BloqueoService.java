package com.voleycoach.service;

import java.time.Duration;
import java.time.Instant;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.voleycoach.model.TipoEventoAuditoria;
import com.voleycoach.model.Usuario;
import com.voleycoach.repository.UsuarioRepository;
import com.voleycoach.service.excepcion.DatosInvalidosException;
import com.voleycoach.service.excepcion.RecursoNoEncontradoException;

// Bloqueo automático por contraseñas incorrectas (no cierra las sesiones
// abiertas) y bloqueo manual del administrador (sí las cierra). Decisión 25.
@Service
@Transactional
public class BloqueoService {

    public static final int INTENTOS_MAXIMOS = 5;
    public static final Duration DURACION_BLOQUEO = Duration.ofMinutes(15);

    private final UsuarioRepository usuarios;
    private final RefreshTokenService refreshTokenService;
    private final AuditoriaService auditoria;

    public BloqueoService(
            UsuarioRepository usuarios,
            RefreshTokenService refreshTokenService,
            AuditoriaService auditoria) {
        this.usuarios = usuarios;
        this.refreshTokenService = refreshTokenService;
        this.auditoria = auditoria;
    }

    // Un login fallido. Si el email no existe, no hace nada. Hace commit antes
    // de que el login responda 401 (LoginService.login no es transaccional),
    // por eso el intento no se pierde.
    public void registrarFallo(String email) {
        usuarios.buscarParaActualizarPorEmail(Usuario.normalizarEmail(email)).ifPresent(usuario -> {
            auditoria.registrar(TipoEventoAuditoria.LOGIN_FALLIDO, null, usuario.getId(), null);
            usuario.setIntentosFallidos(usuario.getIntentosFallidos() + 1);
            if (usuario.getIntentosFallidos() >= INTENTOS_MAXIMOS) {
                usuario.setBloqueadoHasta(Instant.now().plus(DURACION_BLOQUEO));
                usuario.setIntentosFallidos(0);
                auditoria.registrar(TipoEventoAuditoria.BLOQUEO_AUTOMATICO, null, usuario.getId(),
                        INTENTOS_MAXIMOS + " contraseñas incorrectas seguidas");
            }
        });
    }

    // Un login correcto reinicia la cuenta.
    public void registrarExito(int usuarioId) {
        usuarios.buscarParaActualizar(usuarioId).ifPresent(usuario -> {
            usuario.setIntentosFallidos(0);
            usuario.setBloqueadoHasta(null);
        });
    }

    public void bloquear(int adminId, int usuarioId) {
        if (adminId == usuarioId) {
            throw new DatosInvalidosException("No podés bloquearte a vos mismo.");
        }
        Usuario usuario = usuarios.buscarParaActualizar(usuarioId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado"));
        usuario.setBloqueoManual(true);
        // Limpia el contexto de persistencia: el cambio se vuelca antes.
        refreshTokenService.revocarTodos(usuarioId);
        auditoria.registrar(TipoEventoAuditoria.BLOQUEO_MANUAL, adminId, usuarioId, null);
    }

    // Levanta el bloqueo manual y el automático.
    public void desbloquear(int adminId, int usuarioId) {
        Usuario usuario = usuarios.buscarParaActualizar(usuarioId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado"));
        usuario.setBloqueoManual(false);
        usuario.setBloqueadoHasta(null);
        usuario.setIntentosFallidos(0);
        auditoria.registrar(TipoEventoAuditoria.DESBLOQUEO, adminId, usuarioId, null);
    }
}
