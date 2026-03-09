package com.roomly.user;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import reactor.test.StepVerifier;

import java.math.BigDecimal;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.NONE)
@Testcontainers
class UserRepositoryTest {

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16")
            .withDatabaseName("roomly_test")
            .withUsername("roomly")
            .withPassword("roomly");

    @DynamicPropertySource
    static void props(DynamicPropertyRegistry registry) {
        registry.add("spring.r2dbc.url", () ->
            "r2dbc:postgresql://" + postgres.getHost() + ":" + postgres.getMappedPort(5432) + "/roomly_test");
        registry.add("spring.r2dbc.username", () -> "roomly");
        registry.add("spring.r2dbc.password", () -> "roomly");
        registry.add("spring.flyway.url", postgres::getJdbcUrl);
        registry.add("spring.flyway.user", () -> "roomly");
        registry.add("spring.flyway.password", () -> "roomly");
    }

    @Autowired
    UserRepository userRepository;

    @Test
    void savesAndFindsUserByEmail() {
        User user = new User(null, "Gabriel", "gabriel@test.com", "hashed", new BigDecimal("3000.00"), null);

        StepVerifier.create(
            userRepository.save(user)
                .flatMap(saved -> userRepository.findByEmail("gabriel@test.com"))
        )
        .expectNextMatches(found -> found.email().equals("gabriel@test.com") && found.name().equals("Gabriel"))
        .verifyComplete();
    }

    @Test
    void returnsEmptyWhenEmailNotFound() {
        StepVerifier.create(userRepository.findByEmail("notfound@test.com"))
                .verifyComplete();
    }
}
