package com.voleycoach.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

// Sin Spring: el secreto del access token se valida al armar la clave.
class SecurityConfigTest {

    private final SecurityConfig config = new SecurityConfig();

    @Test
    void sinSecretoNoArranca() {
        assertThatThrownBy(() -> config.claveJwt(""))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void conUnSecretoDe31BytesNoArranca() {
        assertThatThrownBy(() -> config.claveJwt("a".repeat(31)))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void conUnSecretoDe32BytesFunciona() {
        assertThat(config.claveJwt("a".repeat(32)).getEncoded()).hasSize(32);
    }
}
