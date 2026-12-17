package com.voleycoach.controller;

import java.util.Optional;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.ErrorResponseException;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.voleycoach.dto.LoginRequest;
import com.voleycoach.dto.LoginResponse;
import com.voleycoach.service.LoginService;

import jakarta.validation.Valid;

// El refresh token viaja solo en la cookie voley_refresh.
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final LoginService loginService;

    public AuthController(LoginService loginService) {
        this.loginService = loginService;
    }

    // Público (ver SecurityConfig). El 401 no dice si falló la contraseña o
    // si el usuario no existe o está inactivo.
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        try {
            return RefreshTokenCookie.respuesta(loginService.login(request));
        } catch (AuthenticationException e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Email o contraseña incorrectos");
        }
    }

    // Público. Rota el refresh token: el usado sigue valiendo 60 segundos más.
    // Si llega uno reemplazado hace más de ese margen se cierran todas las
    // sesiones del usuario (decisión 19). El cuerpo se ignora.
    @PostMapping("/refresh")
    public ResponseEntity<LoginResponse> refresh(
            @CookieValue(name = RefreshTokenCookie.NOMBRE, required = false) String refreshToken) {
        Optional<LoginService.Sesion> sesion = refreshToken == null
                ? Optional.empty()
                : loginService.renovar(refreshToken);
        return RefreshTokenCookie.respuesta(sesion.orElseThrow(AuthController::refreshInvalido));
    }

    // Público y siempre 204: no dice si el token existía. Siempre borra la cookie.
    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @CookieValue(name = RefreshTokenCookie.NOMBRE, required = false) String refreshToken) {
        if (refreshToken != null) {
            loginService.logout(refreshToken);
        }
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, RefreshTokenCookie.borrar().toString())
                .build();
    }

    // 401 en ProblemDetail, más la cookie borrada.
    private static ErrorResponseException refreshInvalido() {
        ErrorResponseException e = new ErrorResponseException(HttpStatus.UNAUTHORIZED,
                ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, "Refresh token inválido"), null);
        e.getHeaders().add(HttpHeaders.SET_COOKIE, RefreshTokenCookie.borrar().toString());
        return e;
    }
}
