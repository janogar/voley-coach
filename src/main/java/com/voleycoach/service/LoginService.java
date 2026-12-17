package com.voleycoach.service;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import com.voleycoach.dto.LoginRequest;
import com.voleycoach.dto.LoginResponse;
import com.voleycoach.model.Rol;
import com.voleycoach.model.Usuario;
import com.voleycoach.security.JwtAUsuarioPrincipal;
import com.voleycoach.security.UsuarioAutenticado;
import com.voleycoach.security.UsuarioPrincipal;
import com.voleycoach.service.RefreshTokenService.Rotacion;

// Login con email y contraseña: devuelve un access token JWT de 15 minutos con
// el id del usuario (sub) y su rol, y un refresh token de 30 días sin uso
// (decisión 19). Renovación con rotación y logout. Si el usuario debe cambiar
// la contraseña, el access token lo dice en un claim.
// No es transaccional a propósito: el fallo se registra en BloqueoService, que
// hace commit antes de que el login responda 401.
@Service
public class LoginService {

    public static final Duration DURACION_ACCESO = Duration.ofMinutes(15);
    public static final String TIPO = "Bearer";

    // El cuerpo de la respuesta y, aparte, el refresh token, que el controller
    // pone en la cookie.
    public record Sesion(LoginResponse respuesta, String refreshToken) {
    }

    private final AuthenticationManager authenticationManager;
    private final JwtEncoder jwtEncoder;
    private final RefreshTokenService refreshTokenService;
    private final BloqueoService bloqueoService;

    public LoginService(
            AuthenticationManager authenticationManager,
            JwtEncoder jwtEncoder,
            RefreshTokenService refreshTokenService,
            BloqueoService bloqueoService) {
        this.authenticationManager = authenticationManager;
        this.jwtEncoder = jwtEncoder;
        this.refreshTokenService = refreshTokenService;
        this.bloqueoService = bloqueoService;
    }

    // Credenciales incorrectas, usuario inexistente, inactivo o bloqueado lanzan
    // AuthenticationException, sin distinguir el motivo. Solo la contraseña
    // incorrecta cuenta como intento fallido (y se audita): con la cuenta
    // bloqueada o inactiva no se cuenta ni se audita.
    public Sesion login(LoginRequest request) throws AuthenticationException {
        String email = Usuario.normalizarEmail(request.email());
        UsuarioPrincipal principal;
        try {
            principal = (UsuarioPrincipal) authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(email, request.password()))
                    .getPrincipal();
        } catch (BadCredentialsException e) {
            bloqueoService.registrarFallo(email);
            throw e;
        }
        UsuarioAutenticado usuario = principal.usuarioAutenticado();
        // La contraseña era correcta al autenticar: si ya no lo es (reseteo o
        // bloqueo manual en el medio) no cuenta como intento fallido.
        Rotacion apertura = refreshTokenService.abrir(usuario.id(), request.password())
                .orElseThrow(() -> new BadCredentialsException("Credenciales incorrectas"));
        bloqueoService.registrarExito(usuario.id());
        return respuesta(apertura.usuarioId(), apertura.rol(), apertura.debeCambiarPassword(),
                apertura.refreshToken());
    }

    // Par nuevo tras cambiar la contraseña: ya sin la marca de cambio pendiente.
    public Sesion nuevaSesion(int usuarioId, Rol rol) {
        return respuesta(usuarioId, rol, false, refreshTokenService.emitir(usuarioId));
    }

    // Rota el refresh token y devuelve un par nuevo. Vacío si el token no sirve
    // (inexistente, vencido, cerrado o de un usuario inactivo o con bloqueo manual).
    public Optional<Sesion> renovar(String refreshToken) {
        return refreshTokenService.rotar(refreshToken)
                .map(rotacion -> respuesta(rotacion.usuarioId(), rotacion.rol(),
                        rotacion.debeCambiarPassword(), rotacion.refreshToken()));
    }

    public void logout(String refreshToken) {
        refreshTokenService.revocar(refreshToken);
    }

    private Sesion respuesta(int usuarioId, Rol rol, boolean debeCambiarPassword, String refreshToken) {
        return new Sesion(new LoginResponse(emitirToken(usuarioId, rol, debeCambiarPassword), TIPO,
                DURACION_ACCESO.toSeconds()), refreshToken);
    }

    // El claim debeCambiarPassword va solo cuando es true.
    public String emitirToken(int usuarioId, Rol rol, boolean debeCambiarPassword) {
        Instant ahora = Instant.now();
        JwtClaimsSet.Builder builder = JwtClaimsSet.builder()
                .subject(String.valueOf(usuarioId))
                .claim(JwtAUsuarioPrincipal.CLAIM_ROL, rol.name())
                .issuedAt(ahora)
                .expiresAt(ahora.plus(DURACION_ACCESO));
        if (debeCambiarPassword) {
            builder.claim(JwtAUsuarioPrincipal.CLAIM_DEBE_CAMBIAR_PASSWORD, true);
        }
        JwtClaimsSet claims = builder.build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }
}
