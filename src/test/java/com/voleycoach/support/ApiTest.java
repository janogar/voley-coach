package com.voleycoach.support;

import static org.assertj.core.api.Assertions.assertThat;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

import com.voleycoach.controller.RefreshTokenCookie;
import com.voleycoach.model.Rol;
import com.voleycoach.model.Usuario;
import com.voleycoach.repository.UsuarioRepository;
import com.voleycoach.service.LoginService;

import jakarta.servlet.http.Cookie;

// Base para tests de integración con MockMvc y PostgreSQL (Testcontainers).
// Cada test corre en una transacción que se revierte al terminar: MockMvc
// ejecuta el request en el mismo hilo, así que también se revierte lo que
// escriben los controllers.
@SpringBootTest
@AutoConfigureMockMvc
@Import(PostgresTestcontainersConfig.class)
@Transactional
public abstract class ApiTest {

    public static final String PASSWORD = "password-de-prueba";

    @Autowired
    protected MockMvc mvc;

    @Autowired
    protected LoginService loginService;

    @Autowired
    protected UsuarioRepository usuarios;

    @Autowired
    protected PasswordEncoder passwordEncoder;

    // Usuario activo con contraseña PASSWORD.
    protected Usuario usuario(String email, Rol rol) {
        return usuario(email, rol, true);
    }

    protected Usuario usuario(String email, Rol rol, boolean activo) {
        return usuarios.save(new Usuario("Nombre de prueba", email, passwordEncoder.encode(PASSWORD), rol, activo));
    }

    // Manda un access token real (Authorization: Bearer) emitido para ese
    // usuario: pasa por la validación JWT y deja el principal con id y rol.
    protected RequestPostProcessor conCredenciales(Usuario usuario) {
        return conToken(loginService.emitirToken(usuario.getId(), usuario.getRol(), usuario.isDebeCambiarPassword()));
    }

    protected static RequestPostProcessor conToken(String token) {
        return request -> {
            request.addHeader("Authorization", "Bearer " + token);
            return request;
        };
    }

    // Cookie voley_refresh que dejó la respuesta. Falla si no hay.
    protected static Cookie cookieRefresh(ResultActions resultado) {
        Cookie cookie = resultado.andReturn().getResponse().getCookie(RefreshTokenCookie.NOMBRE);
        assertThat(cookie).as("cookie " + RefreshTokenCookie.NOMBRE).isNotNull();
        return cookie;
    }

    // Valor del refresh token de la cookie de la respuesta.
    protected static String refreshTokenDeLaCookie(ResultActions resultado) {
        return cookieRefresh(resultado).getValue();
    }

    // Cookie voley_refresh para mandar en un request.
    protected static Cookie conCookieRefresh(String refreshToken) {
        return new Cookie(RefreshTokenCookie.NOMBRE, refreshToken);
    }
}
