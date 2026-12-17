package com.voleycoach.config;

import java.nio.charset.StandardCharsets;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.authorization.AuthenticatedAuthorizationManager;
import org.springframework.security.authorization.AuthorizationManager;
import org.springframework.security.authorization.AuthorityAuthorizationManager;
import org.springframework.security.authorization.AuthorizationManagers;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.RequestAuthorizationContext;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.AndRequestMatcher;
import org.springframework.security.web.util.matcher.NegatedRequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;

import com.voleycoach.model.Rol;
import com.voleycoach.security.JwtAUsuarioPrincipal;
import com.voleycoach.security.RespuestaProblemaJson;
import com.voleycoach.security.UsuarioDetailsService;

@Configuration
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // HS256 pide una clave de al menos 256 bits.
    private static final int BYTES_MINIMOS_SECRETO = 32;

    // Clave del access token, desde JWT_SECRET. Sin secreto, o con uno corto,
    // la app no arranca.
    @Bean
    public SecretKey claveJwt(@Value("${app.jwt.secret:}") String secreto) {
        byte[] bytes = secreto.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < BYTES_MINIMOS_SECRETO) {
            throw new IllegalStateException("JWT_SECRET falta o es demasiado corto: HS256 necesita al menos "
                    + BYTES_MINIMOS_SECRETO + " bytes");
        }
        return new SecretKeySpec(bytes, "HmacSHA256");
    }

    @Bean
    public JwtEncoder jwtEncoder(SecretKey claveJwt) {
        return NimbusJwtEncoder.withSecretKey(claveJwt).algorithm(MacAlgorithm.HS256).build();
    }

    @Bean
    public JwtDecoder jwtDecoder(SecretKey claveJwt) {
        return NimbusJwtDecoder.withSecretKey(claveJwt).macAlgorithm(MacAlgorithm.HS256).build();
    }

    // Lo usa el login para validar email y contraseña con UsuarioDetailsService
    // (un usuario inactivo también falla).
    @Bean
    public AuthenticationManager authenticationManager(
            UsuarioDetailsService usuarioDetailsService,
            PasswordEncoder passwordEncoder) {
        DaoAuthenticationProvider proveedor = new DaoAuthenticationProvider(usuarioDetailsService);
        proveedor.setPasswordEncoder(passwordEncoder);
        return new ProviderManager(proveedor);
    }

    // Una sola cadena: access token JWT (Bearer), sin estado, sin CSRF ni login
    // por formulario. Fuera de /api/** y /actuator/**, los GET y HEAD son
    // públicos: son la web (archivos estáticos y rutas de la SPA; ver
    // SpaConfig). GET /actuator/health también. Lo demás pide token y, si falta,
    // da 401, nunca un redirect.
    // Con debeCambiarPassword=true en el token, todo lo que pide token da 403,
    // salvo POST /api/yo/password (el cambio de contraseña).
    // /api/usuarios/** y /api/auditoria/** son solo del ADMIN: este es el único
    // lugar donde se controla el rol, los servicios no lo repiten.
    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            RespuestaProblemaJson problema) throws Exception {

        http
                .authorizeHttpRequests(autorizacion -> autorizacion
                        .requestMatchers(
                                "/api/auth/*",
                                "/error")
                        .permitAll()
                        .requestMatchers(HttpMethod.GET, "/actuator/health")
                        .permitAll()
                        .requestMatchers(rutasDeLaWeb())
                        .permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/yo/password")
                        .authenticated()
                        .requestMatchers("/api/usuarios/**", "/api/auditoria/**")
                        .access(AuthorizationManagers.allOf(
                                sesionSinPasswordPendiente(),
                                AuthorityAuthorizationManager.hasRole(Rol.ADMIN.name())))
                        .anyRequest()
                        .access(sesionSinPasswordPendiente()))
                .sessionManagement(sesion -> sesion
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .csrf(csrf -> csrf.disable())
                .logout(logout -> logout.disable())
                .oauth2ResourceServer(recurso -> recurso
                        .authenticationEntryPoint(problema.noAutenticado())
                        .accessDeniedHandler(problema.accesoDenegado())
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(new JwtAUsuarioPrincipal())))
                // 401/403 en JSON (ProblemDetail).
                .exceptionHandling(errores -> errores
                        .authenticationEntryPoint(problema.noAutenticado())
                        .accessDeniedHandler(problema.accesoDenegado()));

        return http.build();
    }

    // Autenticado y sin el cambio de contraseña pendiente.
    private static AuthorizationManager<RequestAuthorizationContext> sesionSinPasswordPendiente() {
        return AuthorizationManagers.allOf(
                AuthenticatedAuthorizationManager.authenticated(),
                AuthorizationManagers.not(AuthorityAuthorizationManager.hasAuthority(
                        JwtAUsuarioPrincipal.PASSWORD_PENDIENTE)));
    }

    // GET y HEAD fuera de /api/** y /actuator/**. PathPatternRequestMatcher
    // compara contra la ruta ya decodificada, igual que Spring MVC, así que una
    // ruta codificada no puede pasar por web y llegar a un controller de /api.
    private static RequestMatcher rutasDeLaWeb() {
        PathPatternRequestMatcher.Builder rutas = PathPatternRequestMatcher.withDefaults();
        return new AndRequestMatcher(
                new OrRequestMatcher(rutas.matcher(HttpMethod.GET, "/**"), rutas.matcher(HttpMethod.HEAD, "/**")),
                new NegatedRequestMatcher(new OrRequestMatcher(rutas.matcher("/api/**"), rutas.matcher("/actuator/**"))));
    }
}
