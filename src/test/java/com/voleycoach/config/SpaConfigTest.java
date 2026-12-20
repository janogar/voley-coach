package com.voleycoach.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.tomcat.servlet.TomcatServletWebServerFactory;
import org.springframework.boot.web.server.WebServerFactoryCustomizer;
import org.springframework.boot.web.server.servlet.ConfigurableServletWebServerFactory;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import com.voleycoach.model.Rol;
import com.voleycoach.service.LoginService;
import com.voleycoach.support.PostgresTestcontainersConfig;

// Con el index.html de prueba de src/test/resources/static.
@SpringBootTest
@AutoConfigureMockMvc
@Import(PostgresTestcontainersConfig.class)
class SpaConfigTest {

    private static final String INDEX = "index de prueba (SpaConfigTest)";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private LoginService loginService;

    @Autowired
    @Qualifier("mimeManifest")
    private WebServerFactoryCustomizer<ConfigurableServletWebServerFactory> mimeManifest;

    @Test
    void laRaizLlevaAlIndex() throws Exception {
        mvc.perform(get("/")).andExpect(status().isOk()).andExpect(forwardedUrl("index.html"));
    }

    @Test
    void recargarUnaRutaDeLaWebDevuelveElIndex() throws Exception {
        for (String ruta : new String[] { "/login", "/ejercicios/7" }) {
            mvc.perform(get(ruta))
                    .andExpect(status().isOk())
                    .andExpect(content().string(containsString(INDEX)));
        }
    }

    @Test
    void loQueNoExisteEnLaApiOEsUnArchivoDa404SinIndex() throws Exception {
        // La API pide token: con uno real, lo que no existe da 404 y no el index.
        String token = loginService.emitirToken(1, Rol.COACH, false);
        mvc.perform(get("/api/no-existe").header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound())
                .andExpect(content().string(not(containsString(INDEX))));
        for (String ruta : new String[] { "/favicon.ico", "/assets/viejo.js" }) {
            mvc.perform(get(ruta))
                    .andExpect(status().isNotFound())
                    .andExpect(content().string(not(containsString(INDEX))));
        }
    }

    @Test
    void losArchivosDeLaPwaSeSirvenSinLoginYConHeadersAdecuados() throws Exception {
        mvc.perform(get("/manifest.webmanifest"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-cache"))
                .andExpect(content().string(containsString("Volley Coach")))
                .andExpect(content().string(not(containsString(INDEX))));
        mvc.perform(get("/sw.js"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", containsString("javascript")))
                .andExpect(header().string("Cache-Control", "no-cache"))
                .andExpect(content().string(containsString("sw de prueba")))
                .andExpect(content().string(not(containsString(INDEX))));
    }

    @Test
    void elServidorRegistraElMimeDeWebmanifest() {
        TomcatServletWebServerFactory fabrica = new TomcatServletWebServerFactory();
        mimeManifest.customize(fabrica);
        assertThat(fabrica.getSettings().getMimeMappings().get("webmanifest"))
                .isEqualTo("application/manifest+json");
        assertThat(fabrica.getSettings().getMimeMappings().get("js")).contains("javascript");
    }

    @Test
    void elEstadoDeLaAppRespondeSinElIndex() throws Exception {
        mvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }
}
