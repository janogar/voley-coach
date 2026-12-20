package com.voleycoach.service;

import java.nio.charset.StandardCharsets;
import java.time.Instant;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.voleycoach.dto.CambiarPasswordRequest;
import com.voleycoach.dto.ResetPasswordRequest;
import com.voleycoach.model.TipoEventoAuditoria;
import com.voleycoach.model.Usuario;
import com.voleycoach.repository.UsuarioRepository;
import com.voleycoach.service.excepcion.AccesoDenegadoException;
import com.voleycoach.service.excepcion.DatosInvalidosException;
import com.voleycoach.service.excepcion.RecursoNoEncontradoException;

// Cambio de contraseña propio y reseteo por el administrador. Los dos cierran
// todas las sesiones del usuario.
@Service
@Transactional
public class PasswordService {

    // Decisión 23. El máximo es el de BCrypt: con más de 72 bytes lanza una
    // excepción.
    public static final int LARGO_MINIMO = 10;
    public static final int BYTES_MAXIMOS = 72;

    private final UsuarioRepository usuarios;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenService refreshTokenService;
    private final AuditoriaService auditoria;
    private final BloqueoService bloqueoService;

    public PasswordService(
            UsuarioRepository usuarios,
            PasswordEncoder passwordEncoder,
            RefreshTokenService refreshTokenService,
            AuditoriaService auditoria,
            BloqueoService bloqueoService) {
        this.usuarios = usuarios;
        this.passwordEncoder = passwordEncoder;
        this.refreshTokenService = refreshTokenService;
        this.auditoria = auditoria;
        this.bloqueoService = bloqueoService;
    }

    // Única validación de contraseñas nuevas (cambio, reseteo, alta y primer
    // ADMIN). Las de solo espacios se rechazan porque el login no las acepta.
    public static void validar(String password) {
        if (password == null || password.isBlank() || password.length() < LARGO_MINIMO) {
            throw new DatosInvalidosException(
                    "Password must be at least " + LARGO_MINIMO + " characters long.");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > BYTES_MAXIMOS) {
            throw new DatosInvalidosException(
                    "Password is too long: it cannot exceed " + BYTES_MAXIMOS + " bytes.");
        }
    }

    // El cambio de contraseña propio no se audita (solo el bloqueo automático).
    // noRollbackFor: ante contraseña actual incorrecta se lanza DatosInvalidosException
    // (400), pero el intento sumado y el eventual bloqueo se confirman en esta misma
    // transacción que ya tiene la fila bloqueada con buscarParaActualizar. Las otras
    // validaciones fallan antes de modificar el usuario.
    @Transactional(noRollbackFor = DatosInvalidosException.class)
    public void cambiar(int usuarioId, CambiarPasswordRequest request) {
        Usuario usuario = usuarios.buscarParaActualizar(usuarioId)
                .orElseThrow(() -> new RecursoNoEncontradoException("User not found"));
        // Antes de mirar la contraseña: su access token vive hasta 15 minutos
        // y, si no, un usuario bloqueado o inactivo podría encadenar sesiones
        // nuevas cambiando la contraseña.
        if (usuario.isBloqueoManual() || !usuario.isActivo()) {
            throw new AccesoDenegadoException("You cannot change your password.");
        }
        // Decisión 61: con el bloqueo automático vigente no se mira la contraseña,
        // no se suma y no se alarga el bloqueo.
        if (usuario.estaBloqueado(Instant.now())) {
            throw new AccesoDenegadoException("Too many attempts. Please try again in a few minutes.");
        }
        // 400 y no 401, pero suma al mismo contador que el login (decisión 61).
        if (!passwordEncoder.matches(request.passwordActual(), usuario.getPasswordHash())) {
            bloqueoService.contarFallo(usuario);
            throw new DatosInvalidosException("Current password is incorrect.");
        }
        validar(request.passwordNueva());
        // Decisión 26.
        if (passwordEncoder.matches(request.passwordNueva(), usuario.getPasswordHash())) {
            throw new DatosInvalidosException("New password must be different from the current password.");
        }
        usuario.setPasswordHash(passwordEncoder.encode(request.passwordNueva()));
        usuario.setDebeCambiarPassword(false);
        bloqueoService.reiniciar(usuario);
        // Limpia el contexto de persistencia: el cambio se vuelca antes.
        refreshTokenService.revocarTodos(usuarioId);
    }

    // La contraseña queda como temporal: el usuario tiene que cambiarla.
    public void resetear(int adminId, int usuarioId, ResetPasswordRequest request) {
        Usuario usuario = usuarios.buscarParaActualizar(usuarioId)
                .orElseThrow(() -> new RecursoNoEncontradoException("User not found"));
        validar(request.password());
        usuario.setPasswordHash(passwordEncoder.encode(request.password()));
        usuario.setDebeCambiarPassword(true);
        refreshTokenService.revocarTodos(usuarioId);
        auditoria.registrar(TipoEventoAuditoria.RESET_PASSWORD, adminId, usuarioId, null);
    }
}
