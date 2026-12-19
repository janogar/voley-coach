package com.voleycoach.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.voleycoach.model.RefreshToken;
import com.voleycoach.model.Rol;
import com.voleycoach.model.Usuario;
import com.voleycoach.repository.RefreshTokenRepository;
import com.voleycoach.repository.UsuarioRepository;

// Refresh tokens opacos de 30 días sin uso, con rotación (decisión 19). Al
// rotar, el token viejo se acepta 60 segundos más, para que la mala señal no
// cierre la sesión. En la base queda solo el SHA-256 del valor.
@Service
@Transactional
public class RefreshTokenService {

    public static final Duration DURACION = Duration.ofDays(30);
    public static final Duration MARGEN_REEMPLAZADO = Duration.ofSeconds(60);

    private static final int BYTES_TOKEN = 32;

    private final RefreshTokenRepository refreshTokens;
    private final UsuarioRepository usuarios;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom aleatorio = new SecureRandom();

    public RefreshTokenService(
            RefreshTokenRepository refreshTokens, UsuarioRepository usuarios, PasswordEncoder passwordEncoder) {
        this.refreshTokens = refreshTokens;
        this.usuarios = usuarios;
        this.passwordEncoder = passwordEncoder;
    }

    // Resultado de una rotación: el usuario, si debe cambiar la contraseña y
    // su refresh token nuevo.
    public record Rotacion(int usuarioId, Rol rol, boolean debeCambiarPassword, String refreshToken) {
    }

    // Crea un token para el usuario y devuelve su valor en claro (no se guarda).
    public String emitir(int usuarioId) {
        byte[] bytes = new byte[BYTES_TOKEN];
        aleatorio.nextBytes(bytes);
        String valor = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        Instant ahora = Instant.now();
        refreshTokens.save(new RefreshToken(
                usuarios.getReferenceById(usuarioId), hash(valor), ahora, ahora.plus(DURACION)));
        return valor;
    }

    // Abre la sesión de un login ya autenticado. Toma el bloqueo del usuario y
    // vuelve a comprobar la contraseña: si entre la autenticación y acá se
    // reseteó o se bloqueó a mano, no deja una sesión abierta con la clave
    // vieja. Vacío si el usuario ya no existe, está inactivo o con bloqueo
    // manual, o la contraseña ya no coincide.
    public Optional<Rotacion> abrir(int usuarioId, String password) {
        Optional<Usuario> encontrado = usuarios.buscarParaActualizar(usuarioId);
        if (encontrado.isEmpty()) {
            return Optional.empty();
        }
        Usuario usuario = encontrado.get();
        if (!usuario.isActivo() || usuario.isBloqueoManual()
                || !passwordEncoder.matches(password, usuario.getPasswordHash())) {
            return Optional.empty();
        }
        return Optional.of(new Rotacion(usuarioId, usuario.getRol(), usuario.isDebeCambiarPassword(),
                emitir(usuarioId)));
    }

    // Marca el token como reemplazado y emite uno nuevo. Vacío si no existe, si
    // la sesión ya se cerró (revocado), si venció, o si el usuario está inactivo
    // o con bloqueo manual. El bloqueo automático no impide renovar.
    // Un token reemplazado hace más de 60 segundos es una reutilización: se
    // cierran todas las sesiones del usuario. Devuelve Optional en vez de lanzar
    // una excepción para que esa revocación no se deshaga con un rollback.
    public Optional<Rotacion> rotar(String valor) {
        if (valor == null || valor.isBlank()) {
            return Optional.empty();
        }
        String tokenHash = hash(valor);
        // Primero el bloqueo del usuario y después el del token, como hacen
        // el cambio y el reseteo de contraseña y el bloqueo manual: si no, su
        // revocación masiva no ve el token nuevo que esta rotación inserta.
        Optional<Integer> idUsuario = refreshTokens.buscarUsuarioId(tokenHash);
        if (idUsuario.isEmpty()) {
            return Optional.empty();
        }
        Usuario usuario = usuarios.buscarParaActualizar(idUsuario.get()).orElse(null);
        Optional<RefreshToken> encontrado = refreshTokens.findByTokenHash(tokenHash);
        if (usuario == null || encontrado.isEmpty()) {
            return Optional.empty();
        }
        RefreshToken token = encontrado.get();
        // La sesión ya se había cerrado: no se tocan las demás, o un dispositivo
        // viejo cerraría el login nuevo.
        if (token.getRevocadoEn() != null) {
            return Optional.empty();
        }
        // Se leen antes los datos del usuario: revocarTodosDelUsuario limpia el
        // contexto de persistencia y separa las entidades.
        int usuarioId = usuario.getId();
        Rol rol = usuario.getRol();
        boolean debeCambiarPassword = usuario.isDebeCambiarPassword();
        boolean activo = usuario.isActivo();
        boolean bloqueoManual = usuario.isBloqueoManual();
        Instant ahora = Instant.now();

        // Se mira antes que el vencimiento.
        if (token.getReemplazadoEn() != null
                && !ahora.isBefore(token.getReemplazadoEn().plus(MARGEN_REEMPLAZADO))) {
            refreshTokens.revocarTodosDelUsuario(usuarioId, ahora);
            return Optional.empty();
        }
        if (!token.getVenceEn().isAfter(ahora) || !activo || bloqueoManual) {
            return Optional.empty();
        }
        // Dentro del margen no se actualiza: el margen no se extiende.
        if (token.getReemplazadoEn() == null) {
            token.setReemplazadoEn(ahora);
        }
        return Optional.of(new Rotacion(usuarioId, rol, debeCambiarPassword, emitir(usuarioId)));
    }

    // Cierra todas las sesiones del usuario (cambio o reseteo de contraseña,
    // bloqueo manual). Limpia el contexto de persistencia: las entidades
    // cargadas antes quedan separadas.
    public void revocarTodos(int usuarioId) {
        refreshTokens.revocarTodosDelUsuario(usuarioId, Instant.now());
    }

    // Logout: cierra la sesión si no estaba cerrada; si el token no existe, no hace nada.
    public void revocar(String valor) {
        if (valor == null || valor.isBlank()) {
            return;
        }
        refreshTokens.findByTokenHash(hash(valor)).ifPresent(token -> {
            if (token.getRevocadoEn() == null) {
                token.setRevocadoEn(Instant.now());
            }
        });
    }

    // Borra los refresh tokens vencidos o revocados todos los días a las 04:00,
    // hora de Argentina (decisión 62). Los reemplazados todavía vigentes sin
    // revocar quedan para detectar reutilización (decisión 19).
    @Scheduled(cron = "0 0 4 * * *", zone = "America/Argentina/Buenos_Aires")
    public int limpiarVencidosORevocados() {
        return refreshTokens.borrarVencidosORevocados(Instant.now());
    }

    // SHA-256 en hex (64 caracteres). Determinístico, para buscar por hash.
    public static String hash(String valor) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(valor.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 no disponible", e);
        }
    }
}
