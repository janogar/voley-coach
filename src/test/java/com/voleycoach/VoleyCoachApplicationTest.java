package com.voleycoach;

import static org.assertj.core.api.Assertions.assertThat;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

import com.voleycoach.support.PostgresTestcontainersConfig;

@SpringBootTest
@Import(PostgresTestcontainersConfig.class)
class VoleyCoachApplicationTest {

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private Flyway flyway;

    @Test
    void arrancaContraPostgres18ConFlyway() {
        assertThat(jdbc.queryForObject("SHOW server_version", String.class)).startsWith("18");
        assertThat(flyway.info().pending()).isEmpty();
    }
}
