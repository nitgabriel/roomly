package com.roomly.auth;

import com.roomly.auth.dto.LoginRequest;
import com.roomly.auth.dto.RegisterRequest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.reactive.AutoConfigureWebTestClient;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.reactive.server.WebTestClient;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureWebTestClient
@Testcontainers
class AuthControllerTest {

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16")
            .withDatabaseName("roomly_test").withUsername("roomly").withPassword("roomly");

    @DynamicPropertySource
    static void props(DynamicPropertyRegistry r) {
        r.add("spring.r2dbc.url", () -> "r2dbc:postgresql://" + postgres.getHost() + ":" + postgres.getMappedPort(5432) + "/roomly_test");
        r.add("spring.r2dbc.username", () -> "roomly");
        r.add("spring.r2dbc.password", () -> "roomly");
        r.add("spring.flyway.url", postgres::getJdbcUrl);
        r.add("spring.flyway.user", () -> "roomly");
        r.add("spring.flyway.password", () -> "roomly");
    }

    @Autowired WebTestClient client;

    @Test
    void registerAndLoginReturnsToken() {
        var register = new RegisterRequest("Gabriel", "gabriel@test.com", "password123", null);
        client.post().uri("/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(register)
                .exchange()
                .expectStatus().isCreated();

        var login = new LoginRequest("gabriel@test.com", "password123");
        client.post().uri("/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(login)
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.token").isNotEmpty();
    }
}
