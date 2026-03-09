package com.roomly.household;

import com.roomly.auth.dto.AuthResponse;
import com.roomly.auth.dto.LoginRequest;
import com.roomly.auth.dto.RegisterRequest;
import com.roomly.household.dto.CreateHouseholdRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.reactive.AutoConfigureWebTestClient;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.reactive.server.WebTestClient;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureWebTestClient
@Testcontainers
class HouseholdControllerTest {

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
    String token;

    @BeforeEach
    void setup() {
        client.post().uri("/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(new RegisterRequest("Owner", "owner@test.com", "pass1234", null))
                .exchange().expectStatus().isCreated();

        token = client.post().uri("/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(new LoginRequest("owner@test.com", "pass1234"))
                .exchange()
                .returnResult(AuthResponse.class)
                .getResponseBody().blockFirst().token();
    }

    @Test
    void createsHouseholdAndReturnsInviteCode() {
        client.post().uri("/households")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(new CreateHouseholdRequest("Casa dos Devs"))
                .exchange()
                .expectStatus().isCreated()
                .expectBody()
                .jsonPath("$.inviteCode").isNotEmpty()
                .jsonPath("$.name").isEqualTo("Casa dos Devs");
    }
}
