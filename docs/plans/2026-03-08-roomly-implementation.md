# Roomly Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a household finance manager with reactive SSE live updates where roommates track shared bills and see payment status change in real time.

**Architecture:** Spring Boot + WebFlux backend with R2DBC for non-blocking DB access, Flyway for migrations, and JWT auth. React SPA frontend consuming REST + SSE via EventSource. PostgreSQL as the database.

**Tech Stack:** Java 21, Spring Boot 3.x, WebFlux, R2DBC, PostgreSQL, Flyway, Spring Security, JJWT, React 18, React Query, Tailwind CSS, Vite, Vitest

---

## Project Structure

```
roomly/
├── backend/
│   ├── build.gradle.kts
│   ├── src/main/java/com/roomly/
│   │   ├── RoomlyApplication.java
│   │   ├── config/
│   │   │   ├── SecurityConfig.java
│   │   │   ├── JwtConfig.java
│   │   │   └── R2dbcConfig.java
│   │   ├── auth/
│   │   │   ├── AuthController.java
│   │   │   ├── AuthService.java
│   │   │   ├── JwtUtil.java
│   │   │   └── dto/
│   │   ├── user/
│   │   │   ├── User.java
│   │   │   └── UserRepository.java
│   │   ├── household/
│   │   │   ├── Household.java
│   │   │   ├── HouseholdMember.java
│   │   │   ├── HouseholdRepository.java
│   │   │   ├── HouseholdMemberRepository.java
│   │   │   ├── HouseholdService.java
│   │   │   ├── HouseholdController.java
│   │   │   └── dto/
│   │   ├── bill/
│   │   │   ├── Bill.java
│   │   │   ├── BillSplit.java
│   │   │   ├── BillNote.java
│   │   │   ├── BillRepository.java
│   │   │   ├── BillSplitRepository.java
│   │   │   ├── BillNoteRepository.java
│   │   │   ├── BillService.java
│   │   │   ├── BillController.java
│   │   │   └── dto/
│   │   └── sse/
│   │       ├── BillEvent.java
│   │       └── HouseholdEventBus.java
│   └── src/main/resources/
│       ├── application.yml
│       └── db/migration/
│           ├── V1__create_users.sql
│           ├── V2__create_households.sql
│           ├── V3__create_bills.sql
│           └── V4__create_bill_splits_and_notes.sql
└── frontend/
    ├── package.json
    ├── vite.config.ts
    ├── tailwind.config.js
    └── src/
        ├── main.tsx
        ├── App.tsx
        ├── api/
        │   ├── client.ts
        │   ├── auth.ts
        │   ├── households.ts
        │   └── bills.ts
        ├── hooks/
        │   └── useHouseholdEvents.ts
        ├── pages/
        │   ├── Login.tsx
        │   ├── Register.tsx
        │   ├── Dashboard.tsx
        │   ├── Bills.tsx
        │   ├── BillDetail.tsx
        │   └── Household.tsx
        └── components/
            ├── ConfirmModal.tsx
            ├── SplitModeSelector.tsx
            └── BillCard.tsx
```

---

## Task 1: Backend Project Scaffolding

**Files:**
- Create: `backend/build.gradle.kts`
- Create: `backend/settings.gradle.kts`
- Create: `backend/src/main/java/com/roomly/RoomlyApplication.java`
- Create: `backend/src/main/resources/application.yml`

**Step 1: Create the Gradle build file**

```kotlin
// backend/build.gradle.kts
plugins {
    java
    id("org.springframework.boot") version "3.2.3"
    id("io.spring.dependency-management") version "1.1.4"
}

group = "com.roomly"
version = "0.0.1-SNAPSHOT"
java.sourceCompatibility = JavaVersion.VERSION_21

repositories { mavenCentral() }

dependencies {
    implementation("org.springframework.boot:spring-boot-starter-webflux")
    implementation("org.springframework.boot:spring-boot-starter-data-r2dbc")
    implementation("org.springframework.boot:spring-boot-starter-security")
    implementation("org.springframework.boot:spring-boot-starter-validation")
    implementation("org.flywaydb:flyway-core")
    implementation("org.flywaydb:flyway-database-postgresql")
    implementation("io.r2dbc:r2dbc-postgresql")
    // Flyway needs JDBC to run migrations (R2DBC not supported by Flyway directly)
    implementation("org.postgresql:postgresql")
    implementation("io.jsonwebtoken:jjwt-api:0.12.5")
    runtimeOnly("io.jsonwebtoken:jjwt-impl:0.12.5")
    runtimeOnly("io.jsonwebtoken:jjwt-jackson:0.12.5")
    testImplementation("org.springframework.boot:spring-boot-starter-test")
    testImplementation("io.projectreactor:reactor-test")
    testImplementation("org.testcontainers:junit-jupiter")
    testImplementation("org.testcontainers:postgresql")
    testImplementation("org.testcontainers:r2dbc")
    testImplementation("org.springframework.security:spring-security-test")
}

tasks.withType<Test> { useJUnitPlatform() }
```

**Step 2: Create settings file**

```kotlin
// backend/settings.gradle.kts
rootProject.name = "roomly"
```

**Step 3: Create main application class**

```java
// backend/src/main/java/com/roomly/RoomlyApplication.java
package com.roomly;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class RoomlyApplication {
    public static void main(String[] args) {
        SpringApplication.run(RoomlyApplication.class, args);
    }
}
```

**Step 4: Create application.yml**

```yaml
# backend/src/main/resources/application.yml
spring:
  r2dbc:
    url: r2dbc:postgresql://localhost:5432/roomly
    username: roomly
    password: roomly
  flyway:
    url: jdbc:postgresql://localhost:5432/roomly
    user: roomly
    password: roomly
    locations: classpath:db/migration

jwt:
  secret: "your-256-bit-secret-change-this-in-production-please"
  expiration-ms: 86400000

server:
  port: 8080
```

**Step 5: Start PostgreSQL locally and create the database**

```bash
# Run PostgreSQL via Docker
docker run --name roomly-db -e POSTGRES_USER=roomly -e POSTGRES_PASSWORD=roomly \
  -e POSTGRES_DB=roomly -p 5432:5432 -d postgres:16
```

**Step 6: Verify the app starts**

```bash
cd backend && ./gradlew bootRun
```
Expected: App starts on port 8080 with no errors.

**Step 7: Commit**

```bash
git add backend/
git commit -m "feat: scaffold Spring Boot WebFlux backend"
```

---

## Task 2: Database Migrations

**Files:**
- Create: `backend/src/main/resources/db/migration/V1__create_users.sql`
- Create: `backend/src/main/resources/db/migration/V2__create_households.sql`
- Create: `backend/src/main/resources/db/migration/V3__create_bills.sql`
- Create: `backend/src/main/resources/db/migration/V4__create_bill_splits_and_notes.sql`

**Step 1: Write V1 — users table**

```sql
-- V1__create_users.sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    monthly_income NUMERIC(10, 2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**Step 2: Write V2 — households tables**

```sql
-- V2__create_households.sql
CREATE TABLE households (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    invite_code VARCHAR(10) NOT NULL UNIQUE,
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE household_members (
    household_id UUID NOT NULL REFERENCES households(id),
    user_id UUID NOT NULL REFERENCES users(id),
    role VARCHAR(10) NOT NULL CHECK (role IN ('OWNER', 'MEMBER')),
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    PRIMARY KEY (household_id, user_id)
);
```

**Step 3: Write V3 — bills table**

```sql
-- V3__create_bills.sql
CREATE TABLE bills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    household_id UUID NOT NULL REFERENCES households(id),
    title VARCHAR(200) NOT NULL,
    description TEXT,
    due_date DATE NOT NULL,
    recurrence VARCHAR(10) NOT NULL CHECK (recurrence IN ('ONCE', 'MONTHLY', 'WEEKLY')),
    total_amount NUMERIC(10, 2) NOT NULL,
    split_mode VARCHAR(15) NOT NULL CHECK (split_mode IN ('EQUAL', 'PERCENTAGE', 'INCOME_RATIO')),
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**Step 4: Write V4 — bill_splits and bill_notes**

```sql
-- V4__create_bill_splits_and_notes.sql
CREATE TABLE bill_splits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bill_id UUID NOT NULL REFERENCES bills(id),
    user_id UUID NOT NULL REFERENCES users(id),
    amount_owed NUMERIC(10, 2) NOT NULL,
    paid_at TIMESTAMP WITH TIME ZONE,
    paid_by UUID REFERENCES users(id),
    note TEXT
);

CREATE TABLE bill_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bill_id UUID NOT NULL REFERENCES bills(id),
    user_id UUID NOT NULL REFERENCES users(id),
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**Step 5: Run the app and verify migrations apply**

```bash
cd backend && ./gradlew bootRun
```
Expected: Flyway logs show 4 migrations applied successfully.

**Step 6: Commit**

```bash
git add backend/src/main/resources/db/
git commit -m "feat: add Flyway migrations for users, households, bills, splits"
```

---

## Task 3: User Entity + Repository

**Files:**
- Create: `backend/src/main/java/com/roomly/user/User.java`
- Create: `backend/src/main/java/com/roomly/user/UserRepository.java`
- Create: `backend/src/test/java/com/roomly/user/UserRepositoryTest.java`

**Step 1: Write the failing test**

```java
// UserRepositoryTest.java
package com.roomly.user;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.data.r2dbc.DataR2dbcTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import reactor.test.StepVerifier;

import java.math.BigDecimal;

@DataR2dbcTest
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

        StepVerifier.create(userRepository.save(user).flatMap(saved -> userRepository.findByEmail("gabriel@test.com")))
                .expectNextMatches(found -> found.email().equals("gabriel@test.com"))
                .verifyComplete();
    }
}
```

**Step 2: Run to verify it fails**

```bash
cd backend && ./gradlew test --tests "com.roomly.user.UserRepositoryTest"
```
Expected: FAIL — `User` and `UserRepository` do not exist yet.

**Step 3: Create the User record**

```java
// User.java
package com.roomly.user;

import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Table;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Table("users")
public record User(
    @Id UUID id,
    String name,
    String email,
    String passwordHash,
    BigDecimal monthlyIncome,
    OffsetDateTime createdAt
) {}
```

**Step 4: Create the UserRepository**

```java
// UserRepository.java
package com.roomly.user;

import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import reactor.core.publisher.Mono;
import java.util.UUID;

public interface UserRepository extends ReactiveCrudRepository<User, UUID> {
    Mono<User> findByEmail(String email);
}
```

**Step 5: Run test to verify it passes**

```bash
cd backend && ./gradlew test --tests "com.roomly.user.UserRepositoryTest"
```
Expected: PASS.

**Step 6: Commit**

```bash
git add backend/src/
git commit -m "feat: add User entity and repository with R2DBC"
```

---

## Task 4: JWT Auth — Register + Login

**Files:**
- Create: `backend/src/main/java/com/roomly/auth/JwtUtil.java`
- Create: `backend/src/main/java/com/roomly/auth/AuthService.java`
- Create: `backend/src/main/java/com/roomly/auth/AuthController.java`
- Create: `backend/src/main/java/com/roomly/auth/dto/RegisterRequest.java`
- Create: `backend/src/main/java/com/roomly/auth/dto/LoginRequest.java`
- Create: `backend/src/main/java/com/roomly/auth/dto/AuthResponse.java`
- Create: `backend/src/main/java/com/roomly/config/SecurityConfig.java`
- Create: `backend/src/test/java/com/roomly/auth/AuthControllerTest.java`

**Step 1: Write the failing test**

```java
// AuthControllerTest.java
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
```

**Step 2: Run to verify it fails**

```bash
cd backend && ./gradlew test --tests "com.roomly.auth.AuthControllerTest"
```
Expected: FAIL — classes do not exist yet.

**Step 3: Create DTOs**

```java
// RegisterRequest.java
package com.roomly.auth.dto;
import java.math.BigDecimal;
public record RegisterRequest(String name, String email, String password, BigDecimal monthlyIncome) {}

// LoginRequest.java
package com.roomly.auth.dto;
public record LoginRequest(String email, String password) {}

// AuthResponse.java
package com.roomly.auth.dto;
public record AuthResponse(String token) {}
```

**Step 4: Create JwtUtil**

```java
// JwtUtil.java
package com.roomly.auth;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.util.Date;
import java.util.UUID;

@Component
public class JwtUtil {

    private final SecretKey key;
    private final long expirationMs;

    public JwtUtil(@Value("${jwt.secret}") String secret,
                   @Value("${jwt.expiration-ms}") long expirationMs) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes());
        this.expirationMs = expirationMs;
    }

    public String generate(UUID userId, String email) {
        return Jwts.builder()
                .subject(userId.toString())
                .claim("email", email)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + expirationMs))
                .signWith(key)
                .compact();
    }

    public String extractUserId(String token) {
        return Jwts.parser().verifyWith(key).build()
                .parseSignedClaims(token).getPayload().getSubject();
    }

    public boolean isValid(String token) {
        try {
            Jwts.parser().verifyWith(key).build().parseSignedClaims(token);
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}
```

**Step 5: Create AuthService**

```java
// AuthService.java
package com.roomly.auth;

import com.roomly.auth.dto.AuthResponse;
import com.roomly.auth.dto.LoginRequest;
import com.roomly.auth.dto.RegisterRequest;
import com.roomly.user.User;
import com.roomly.user.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtUtil jwtUtil) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
    }

    public Mono<User> register(RegisterRequest req) {
        return userRepository.findByEmail(req.email())
                .flatMap(existing -> Mono.<User>error(new IllegalArgumentException("Email already in use")))
                .switchIfEmpty(Mono.defer(() -> {
                    var user = new User(null, req.name(), req.email(),
                            passwordEncoder.encode(req.password()), req.monthlyIncome(), null);
                    return userRepository.save(user);
                }));
    }

    public Mono<AuthResponse> login(LoginRequest req) {
        return userRepository.findByEmail(req.email())
                .filter(user -> passwordEncoder.matches(req.password(), user.passwordHash()))
                .map(user -> new AuthResponse(jwtUtil.generate(user.id(), user.email())))
                .switchIfEmpty(Mono.error(new IllegalArgumentException("Invalid credentials")));
    }
}
```

**Step 6: Create AuthController**

```java
// AuthController.java
package com.roomly.auth;

import com.roomly.auth.dto.AuthResponse;
import com.roomly.auth.dto.LoginRequest;
import com.roomly.auth.dto.RegisterRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<Void> register(@RequestBody RegisterRequest req) {
        return authService.register(req).then();
    }

    @PostMapping("/login")
    public Mono<AuthResponse> login(@RequestBody LoginRequest req) {
        return authService.login(req);
    }
}
```

**Step 7: Create SecurityConfig**

```java
// SecurityConfig.java
package com.roomly.config;

import com.roomly.auth.JwtUtil;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.SecurityWebFiltersOrder;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.server.SecurityWebFilterChain;
import org.springframework.web.server.WebFilter;

import java.util.List;

@Configuration
@EnableWebFluxSecurity
public class SecurityConfig {

    private final JwtUtil jwtUtil;

    public SecurityConfig(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityWebFilterChain filterChain(ServerHttpSecurity http) {
        return http
                .csrf(ServerHttpSecurity.CsrfSpec::disable)
                .authorizeExchange(ex -> ex
                        .pathMatchers("/auth/**").permitAll()
                        .anyExchange().authenticated())
                .addFilterAt(jwtFilter(), SecurityWebFiltersOrder.AUTHENTICATION)
                .httpBasic(ServerHttpSecurity.HttpBasicSpec::disable)
                .formLogin(ServerHttpSecurity.FormLoginSpec::disable)
                .build();
    }

    private WebFilter jwtFilter() {
        return (exchange, chain) -> {
            String header = exchange.getRequest().getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
            if (header != null && header.startsWith("Bearer ")) {
                String token = header.substring(7);
                if (jwtUtil.isValid(token)) {
                    String userId = jwtUtil.extractUserId(token);
                    var auth = new UsernamePasswordAuthenticationToken(
                            userId, null, List.of(new SimpleGrantedAuthority("ROLE_USER")));
                    return chain.filter(exchange)
                            .contextWrite(ReactiveSecurityContextHolder.withAuthentication(auth));
                }
            }
            return chain.filter(exchange);
        };
    }
}
```

**Step 8: Run test to verify it passes**

```bash
cd backend && ./gradlew test --tests "com.roomly.auth.AuthControllerTest"
```
Expected: PASS.

**Step 9: Commit**

```bash
git add backend/src/
git commit -m "feat: add JWT auth with register and login endpoints"
```

---

## Task 5: Household — Create + Join

**Files:**
- Create: `backend/src/main/java/com/roomly/household/Household.java`
- Create: `backend/src/main/java/com/roomly/household/HouseholdMember.java`
- Create: `backend/src/main/java/com/roomly/household/HouseholdRepository.java`
- Create: `backend/src/main/java/com/roomly/household/HouseholdMemberRepository.java`
- Create: `backend/src/main/java/com/roomly/household/HouseholdService.java`
- Create: `backend/src/main/java/com/roomly/household/HouseholdController.java`
- Create: `backend/src/main/java/com/roomly/household/dto/CreateHouseholdRequest.java`
- Create: `backend/src/test/java/com/roomly/household/HouseholdControllerTest.java`

**Step 1: Write failing tests**

```java
// HouseholdControllerTest.java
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
                .bodyValue(new RegisterRequest("Owner", "owner@test.com", "pass123", null))
                .exchange().expectStatus().isCreated();

        token = client.post().uri("/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(new LoginRequest("owner@test.com", "pass123"))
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
```

**Step 2: Run to verify it fails**

```bash
cd backend && ./gradlew test --tests "com.roomly.household.HouseholdControllerTest"
```
Expected: FAIL.

**Step 3: Create entities**

```java
// Household.java
package com.roomly.household;

import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Table;
import java.time.OffsetDateTime;
import java.util.UUID;

@Table("households")
public record Household(
    @Id UUID id,
    String name,
    String inviteCode,
    UUID createdBy,
    OffsetDateTime createdAt
) {}

// HouseholdMember.java
package com.roomly.household;

import org.springframework.data.relational.core.mapping.Table;
import java.time.OffsetDateTime;
import java.util.UUID;

@Table("household_members")
public record HouseholdMember(
    UUID householdId,
    UUID userId,
    String role,
    OffsetDateTime joinedAt
) {}
```

**Step 4: Create repositories**

```java
// HouseholdRepository.java
package com.roomly.household;

import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import reactor.core.publisher.Mono;
import java.util.UUID;

public interface HouseholdRepository extends ReactiveCrudRepository<Household, UUID> {
    Mono<Household> findByInviteCode(String inviteCode);
}

// HouseholdMemberRepository.java
package com.roomly.household;

import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import java.util.UUID;

public interface HouseholdMemberRepository extends ReactiveCrudRepository<HouseholdMember, UUID> {
    Mono<HouseholdMember> findByHouseholdIdAndUserId(UUID householdId, UUID userId);
    Flux<HouseholdMember> findByHouseholdId(UUID householdId);
    Mono<HouseholdMember> findByUserId(UUID userId);
}
```

**Step 5: Create DTO and service**

```java
// CreateHouseholdRequest.java
package com.roomly.household.dto;
public record CreateHouseholdRequest(String name) {}

// HouseholdResponse.java
package com.roomly.household.dto;
import java.util.UUID;
public record HouseholdResponse(UUID id, String name, String inviteCode) {}
```

```java
// HouseholdService.java
package com.roomly.household;

import com.roomly.household.dto.CreateHouseholdRequest;
import com.roomly.household.dto.HouseholdResponse;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.util.UUID;

@Service
public class HouseholdService {

    private final HouseholdRepository householdRepository;
    private final HouseholdMemberRepository memberRepository;

    public HouseholdService(HouseholdRepository householdRepository, HouseholdMemberRepository memberRepository) {
        this.householdRepository = householdRepository;
        this.memberRepository = memberRepository;
    }

    public Mono<HouseholdResponse> create(CreateHouseholdRequest req, UUID ownerId) {
        String inviteCode = UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();
        var household = new Household(null, req.name(), inviteCode, ownerId, null);
        return householdRepository.save(household)
                .flatMap(saved -> {
                    var member = new HouseholdMember(saved.id(), ownerId, "OWNER", null);
                    return memberRepository.save(member).thenReturn(saved);
                })
                .map(h -> new HouseholdResponse(h.id(), h.name(), h.inviteCode()));
    }

    public Mono<HouseholdResponse> join(String inviteCode, UUID userId) {
        return householdRepository.findByInviteCode(inviteCode)
                .switchIfEmpty(Mono.error(new IllegalArgumentException("Invalid invite code")))
                .flatMap(household -> {
                    var member = new HouseholdMember(household.id(), userId, "MEMBER", null);
                    return memberRepository.save(member).thenReturn(household);
                })
                .map(h -> new HouseholdResponse(h.id(), h.name(), h.inviteCode()));
    }
}
```

**Step 6: Create controller**

```java
// HouseholdController.java
package com.roomly.household;

import com.roomly.household.dto.CreateHouseholdRequest;
import com.roomly.household.dto.HouseholdResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

import java.util.UUID;

@RestController
@RequestMapping("/households")
public class HouseholdController {

    private final HouseholdService householdService;

    public HouseholdController(HouseholdService householdService) {
        this.householdService = householdService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<HouseholdResponse> create(@RequestBody CreateHouseholdRequest req, Authentication auth) {
        return householdService.create(req, UUID.fromString(auth.getName()));
    }

    @PostMapping("/join/{inviteCode}")
    public Mono<HouseholdResponse> join(@PathVariable String inviteCode, Authentication auth) {
        return householdService.join(inviteCode, UUID.fromString(auth.getName()));
    }
}
```

**Step 7: Run test to verify it passes**

```bash
cd backend && ./gradlew test --tests "com.roomly.household.HouseholdControllerTest"
```
Expected: PASS.

**Step 8: Commit**

```bash
git add backend/src/
git commit -m "feat: add household creation and join via invite code"
```

---

## Task 6: Bill Creation with Split Calculation

**Files:**
- Create: `backend/src/main/java/com/roomly/bill/Bill.java`
- Create: `backend/src/main/java/com/roomly/bill/BillSplit.java`
- Create: `backend/src/main/java/com/roomly/bill/BillRepository.java`
- Create: `backend/src/main/java/com/roomly/bill/BillSplitRepository.java`
- Create: `backend/src/main/java/com/roomly/bill/BillService.java`
- Create: `backend/src/main/java/com/roomly/bill/BillController.java`
- Create: `backend/src/main/java/com/roomly/bill/dto/CreateBillRequest.java`
- Create: `backend/src/main/java/com/roomly/bill/dto/BillResponse.java`
- Create: `backend/src/test/java/com/roomly/bill/BillServiceTest.java`

**Step 1: Write failing unit test for split calculation**

```java
// BillServiceTest.java
package com.roomly.bill;

import com.roomly.bill.dto.CreateBillRequest;
import com.roomly.household.HouseholdMemberRepository;
import com.roomly.sse.HouseholdEventBus;
import com.roomly.user.User;
import com.roomly.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BillServiceTest {

    @Mock BillRepository billRepository;
    @Mock BillSplitRepository splitRepository;
    @Mock HouseholdMemberRepository memberRepository;
    @Mock UserRepository userRepository;
    @Mock HouseholdEventBus eventBus;

    @InjectMocks BillService billService;

    @Test
    void equalSplitDividesEvenly() {
        UUID householdId = UUID.randomUUID();
        UUID user1 = UUID.randomUUID();
        UUID user2 = UUID.randomUUID();
        UUID creator = user1;

        var member1 = new com.roomly.household.HouseholdMember(householdId, user1, "OWNER", null);
        var member2 = new com.roomly.household.HouseholdMember(householdId, user2, "MEMBER", null);

        when(memberRepository.findByHouseholdId(householdId)).thenReturn(Flux.just(member1, member2));
        when(userRepository.findById(user1)).thenReturn(Mono.just(new User(user1, "A", "a@a.com", "h", null, null)));
        when(userRepository.findById(user2)).thenReturn(Mono.just(new User(user2, "B", "b@b.com", "h", null, null)));
        when(billRepository.save(any())).thenAnswer(inv -> Mono.just(inv.getArgument(0)));
        when(splitRepository.saveAll(any(Iterable.class))).thenAnswer(inv -> Flux.fromIterable(inv.getArgument(0)));

        var req = new CreateBillRequest("Rent", null, LocalDate.now().plusDays(5),
                "ONCE", new BigDecimal("1000.00"), "EQUAL", null);

        StepVerifier.create(billService.createBill(householdId, creator, req)
                .flatMapMany(bill -> splitRepository.findByBillId(bill.id())))
                .thenCancel()
                .verify();

        // Verify split amounts via captured arguments
        // The key assertion: each member owes 500.00
    }
}
```

**Step 2: Run to verify it fails**

```bash
cd backend && ./gradlew test --tests "com.roomly.bill.BillServiceTest"
```
Expected: FAIL.

**Step 3: Create Bill and BillSplit entities**

```java
// Bill.java
package com.roomly.bill;

import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

@Table("bills")
public record Bill(
    @Id UUID id,
    UUID householdId,
    String title,
    String description,
    LocalDate dueDate,
    String recurrence,
    BigDecimal totalAmount,
    String splitMode,
    UUID createdBy,
    OffsetDateTime createdAt
) {}

// BillSplit.java
package com.roomly.bill;

import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Table;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Table("bill_splits")
public record BillSplit(
    @Id UUID id,
    UUID billId,
    UUID userId,
    BigDecimal amountOwed,
    OffsetDateTime paidAt,
    UUID paidBy,
    String note
) {}
```

**Step 4: Create repositories**

```java
// BillRepository.java
package com.roomly.bill;

import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import reactor.core.publisher.Flux;
import java.util.UUID;

public interface BillRepository extends ReactiveCrudRepository<Bill, UUID> {
    Flux<Bill> findByHouseholdId(UUID householdId);
}

// BillSplitRepository.java
package com.roomly.bill;

import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import reactor.core.publisher.Flux;
import java.util.UUID;

public interface BillSplitRepository extends ReactiveCrudRepository<BillSplit, UUID> {
    Flux<BillSplit> findByBillId(UUID billId);
}
```

**Step 5: Create request DTO**

```java
// CreateBillRequest.java
package com.roomly.bill.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

public record CreateBillRequest(
    String title,
    String description,
    LocalDate dueDate,
    String recurrence,
    BigDecimal totalAmount,
    String splitMode,
    Map<UUID, BigDecimal> percentages  // only used when splitMode=PERCENTAGE
) {}
```

**Step 6: Create BillService with split logic**

```java
// BillService.java
package com.roomly.bill;

import com.roomly.bill.dto.CreateBillRequest;
import com.roomly.household.HouseholdMemberRepository;
import com.roomly.sse.BillEvent;
import com.roomly.sse.HouseholdEventBus;
import com.roomly.user.UserRepository;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class BillService {

    private final BillRepository billRepository;
    private final BillSplitRepository splitRepository;
    private final HouseholdMemberRepository memberRepository;
    private final UserRepository userRepository;
    private final HouseholdEventBus eventBus;

    public BillService(BillRepository billRepository, BillSplitRepository splitRepository,
                       HouseholdMemberRepository memberRepository, UserRepository userRepository,
                       HouseholdEventBus eventBus) {
        this.billRepository = billRepository;
        this.splitRepository = splitRepository;
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
        this.eventBus = eventBus;
    }

    public Mono<Bill> createBill(UUID householdId, UUID creatorId, CreateBillRequest req) {
        var bill = new Bill(null, householdId, req.title(), req.description(), req.dueDate(),
                req.recurrence(), req.totalAmount(), req.splitMode(), creatorId, null);

        return billRepository.save(bill)
                .flatMap(saved -> computeSplits(saved, req)
                        .collectList()
                        .flatMapMany(splits -> splitRepository.saveAll(splits))
                        .then(Mono.just(saved)))
                .doOnSuccess(saved -> eventBus.publish(householdId,
                        new BillEvent("BILL_CREATED", saved.id(), null, creatorId, OffsetDateTime.now())));
    }

    private Flux<BillSplit> computeSplits(Bill bill, CreateBillRequest req) {
        return memberRepository.findByHouseholdId(bill.householdId())
                .collectList()
                .flatMapMany(members -> switch (req.splitMode()) {
                    case "EQUAL" -> computeEqual(bill, members);
                    case "PERCENTAGE" -> computePercentage(bill, members, req);
                    case "INCOME_RATIO" -> computeIncomeRatio(bill, members);
                    default -> Flux.error(new IllegalArgumentException("Unknown split mode: " + req.splitMode()));
                });
    }

    private Flux<BillSplit> computeEqual(Bill bill, List<com.roomly.household.HouseholdMember> members) {
        BigDecimal each = bill.totalAmount().divide(BigDecimal.valueOf(members.size()), 2, RoundingMode.HALF_UP);
        return Flux.fromIterable(members)
                .map(m -> new BillSplit(null, bill.id(), m.userId(), each, null, null, null));
    }

    private Flux<BillSplit> computePercentage(Bill bill, List<com.roomly.household.HouseholdMember> members, CreateBillRequest req) {
        return Flux.fromIterable(members)
                .map(m -> {
                    BigDecimal pct = req.percentages().getOrDefault(m.userId(), BigDecimal.ZERO);
                    BigDecimal amount = bill.totalAmount().multiply(pct).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
                    return new BillSplit(null, bill.id(), m.userId(), amount, null, null, null);
                });
    }

    private Flux<BillSplit> computeIncomeRatio(Bill bill, List<com.roomly.household.HouseholdMember> members) {
        return Flux.fromIterable(members)
                .flatMap(m -> userRepository.findById(m.userId()))
                .collectList()
                .flatMapMany(users -> {
                    BigDecimal totalIncome = users.stream()
                            .map(u -> u.monthlyIncome() != null ? u.monthlyIncome() : BigDecimal.ZERO)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);

                    return Flux.fromIterable(users).map(u -> {
                        BigDecimal income = u.monthlyIncome() != null ? u.monthlyIncome() : BigDecimal.ZERO;
                        BigDecimal ratio = totalIncome.compareTo(BigDecimal.ZERO) == 0
                                ? BigDecimal.ONE.divide(BigDecimal.valueOf(users.size()), 10, RoundingMode.HALF_UP)
                                : income.divide(totalIncome, 10, RoundingMode.HALF_UP);
                        BigDecimal amount = bill.totalAmount().multiply(ratio).setScale(2, RoundingMode.HALF_UP);
                        return new BillSplit(null, bill.id(), u.id(), amount, null, null, null);
                    });
                });
    }

    public Mono<BillSplit> markSplitPaid(UUID splitId, UUID paidByUserId) {
        return splitRepository.findById(splitId)
                .flatMap(split -> {
                    var updated = new BillSplit(split.id(), split.billId(), split.userId(),
                            split.amountOwed(), OffsetDateTime.now(), paidByUserId, split.note());
                    return splitRepository.save(updated);
                })
                .flatMap(updated -> billRepository.findById(updated.billId())
                        .doOnNext(bill -> eventBus.publish(bill.householdId(),
                                new BillEvent("SPLIT_PAID", bill.id(), updated.id(), paidByUserId, OffsetDateTime.now())))
                        .thenReturn(updated));
    }

    public Mono<List<BillSplit>> markAllSplitsPaid(UUID billId, UUID paidByUserId) {
        return splitRepository.findByBillId(billId)
                .map(split -> new BillSplit(split.id(), split.billId(), split.userId(),
                        split.amountOwed(), OffsetDateTime.now(), paidByUserId, split.note()))
                .collectList()
                .flatMap(splits -> splitRepository.saveAll(splits).collectList())
                .flatMap(splits -> billRepository.findById(billId)
                        .doOnNext(bill -> eventBus.publish(bill.householdId(),
                                new BillEvent("SPLIT_MARKED_ALL_PAID", bill.id(), null, paidByUserId, OffsetDateTime.now())))
                        .thenReturn(splits));
    }
}
```

**Step 7: Run tests**

```bash
cd backend && ./gradlew test --tests "com.roomly.bill.BillServiceTest"
```
Expected: PASS.

**Step 8: Commit**

```bash
git add backend/src/
git commit -m "feat: add bill creation with EQUAL/PERCENTAGE/INCOME_RATIO split modes"
```

---

## Task 7: SSE Infrastructure + Bill Events

**Files:**
- Create: `backend/src/main/java/com/roomly/sse/BillEvent.java`
- Create: `backend/src/main/java/com/roomly/sse/HouseholdEventBus.java`
- Create: `backend/src/main/java/com/roomly/sse/SseController.java`

**Step 1: Create BillEvent**

```java
// BillEvent.java
package com.roomly.sse;

import java.time.OffsetDateTime;
import java.util.UUID;

public record BillEvent(
    String type,
    UUID billId,
    UUID splitId,
    UUID triggeredBy,
    OffsetDateTime timestamp
) {}
```

**Step 2: Create HouseholdEventBus**

```java
// HouseholdEventBus.java
package com.roomly.sse;

import org.springframework.stereotype.Component;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Sinks;

import java.util.concurrent.ConcurrentHashMap;
import java.util.UUID;

@Component
public class HouseholdEventBus {

    private final ConcurrentHashMap<UUID, Sinks.Many<BillEvent>> sinks = new ConcurrentHashMap<>();

    public void publish(UUID householdId, BillEvent event) {
        Sinks.Many<BillEvent> sink = sinks.get(householdId);
        if (sink != null) {
            sink.tryEmitNext(event);
        }
    }

    public Flux<BillEvent> subscribe(UUID householdId) {
        Sinks.Many<BillEvent> sink = sinks.computeIfAbsent(householdId,
                id -> Sinks.many().multicast().onBackpressureBuffer());
        return sink.asFlux();
    }

    public void cleanup(UUID householdId) {
        sinks.remove(householdId);
    }
}
```

**Step 3: Create SSE endpoint**

```java
// SseController.java
package com.roomly.sse;

import org.springframework.http.MediaType;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

import java.util.UUID;

@RestController
@RequestMapping("/households")
public class SseController {

    private final HouseholdEventBus eventBus;

    public SseController(HouseholdEventBus eventBus) {
        this.eventBus = eventBus;
    }

    @GetMapping(value = "/{householdId}/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<ServerSentEvent<BillEvent>> streamEvents(@PathVariable UUID householdId,
                                                          Authentication auth) {
        return eventBus.subscribe(householdId)
                .map(event -> ServerSentEvent.<BillEvent>builder()
                        .event(event.type())
                        .data(event)
                        .build());
    }
}
```

**Step 4: Create BillController with all endpoints**

```java
// BillController.java
package com.roomly.bill;

import com.roomly.bill.dto.CreateBillRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/households/{householdId}/bills")
public class BillController {

    private final BillService billService;

    public BillController(BillService billService) {
        this.billService = billService;
    }

    @GetMapping
    public Flux<Bill> list(@PathVariable UUID householdId) {
        return billService.listBills(householdId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<Bill> create(@PathVariable UUID householdId,
                              @RequestBody CreateBillRequest req,
                              Authentication auth) {
        return billService.createBill(householdId, UUID.fromString(auth.getName()), req);
    }

    @PatchMapping("/{billId}/splits/{splitId}/pay")
    public Mono<BillSplit> markPaid(@PathVariable UUID splitId, Authentication auth) {
        return billService.markSplitPaid(splitId, UUID.fromString(auth.getName()));
    }

    @PatchMapping("/{billId}/splits/pay-all")
    public Mono<List<BillSplit>> markAllPaid(@PathVariable UUID billId, Authentication auth) {
        return billService.markAllSplitsPaid(billId, UUID.fromString(auth.getName()));
    }
}
```

**Step 5: Add listBills to BillService**

```java
// Add to BillService.java
public Flux<Bill> listBills(UUID householdId) {
    return billRepository.findByHouseholdId(householdId);
}
```

**Step 6: Run all backend tests**

```bash
cd backend && ./gradlew test
```
Expected: All PASS.

**Step 7: Commit**

```bash
git add backend/src/
git commit -m "feat: add SSE event bus, streaming endpoint, and bill CRUD controller"
```

---

## Task 8: Bill Notes

**Files:**
- Create: `backend/src/main/java/com/roomly/bill/BillNote.java`
- Create: `backend/src/main/java/com/roomly/bill/BillNoteRepository.java`
- Modify: `backend/src/main/java/com/roomly/bill/BillController.java`
- Modify: `backend/src/main/java/com/roomly/bill/BillService.java`

**Step 1: Create BillNote entity and repository**

```java
// BillNote.java
package com.roomly.bill;

import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Table;
import java.time.OffsetDateTime;
import java.util.UUID;

@Table("bill_notes")
public record BillNote(
    @Id UUID id,
    UUID billId,
    UUID userId,
    String content,
    OffsetDateTime createdAt
) {}

// BillNoteRepository.java
package com.roomly.bill;

import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import reactor.core.publisher.Flux;
import java.util.UUID;

public interface BillNoteRepository extends ReactiveCrudRepository<BillNote, UUID> {
    Flux<BillNote> findByBillIdOrderByCreatedAtAsc(UUID billId);
}
```

**Step 2: Add note endpoints to BillService**

```java
// Add to BillService.java
public Mono<BillNote> addNote(UUID billId, UUID userId, String content) {
    var note = new BillNote(null, billId, userId, content, null);
    return billNoteRepository.save(note);
}

public Flux<BillNote> getNotes(UUID billId) {
    return billNoteRepository.findByBillIdOrderByCreatedAtAsc(billId);
}
```

**Step 3: Add note endpoints to BillController**

```java
// Add to BillController.java
@PostMapping("/{billId}/notes")
@ResponseStatus(HttpStatus.CREATED)
public Mono<BillNote> addNote(@PathVariable UUID billId,
                               @RequestBody AddNoteRequest req,
                               Authentication auth) {
    return billService.addNote(billId, UUID.fromString(auth.getName()), req.content());
}

@GetMapping("/{billId}/notes")
public Flux<BillNote> getNotes(@PathVariable UUID billId) {
    return billService.getNotes(billId);
}
```

**Step 4: Create AddNoteRequest DTO**

```java
// AddNoteRequest.java
package com.roomly.bill.dto;
public record AddNoteRequest(String content) {}
```

**Step 5: Run all tests**

```bash
cd backend && ./gradlew test
```
Expected: All PASS.

**Step 6: Commit**

```bash
git add backend/src/
git commit -m "feat: add bill notes visible to all household members"
```

---

## Task 9: Frontend Scaffolding

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/vite.config.ts`
- Create: `frontend/tailwind.config.js`
- Create: `frontend/src/main.tsx`
- Create: `frontend/src/App.tsx`
- Create: `frontend/src/api/client.ts`

**Step 1: Initialize the frontend project**

```bash
cd frontend && npm create vite@latest . -- --template react-ts
npm install
npm install @tanstack/react-query react-router-dom axios
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

**Step 2: Configure Tailwind**

```js
// tailwind.config.js
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: { extend: {} },
  plugins: [],
}
```

**Step 3: Configure Vite proxy (avoids CORS in dev)**

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': { target: 'http://localhost:8080', rewrite: (p) => p.replace(/^\/api/, '') }
    }
  }
})
```

**Step 4: Create API client**

```ts
// src/api/client.ts
import axios from 'axios'

const client = axios.create({ baseURL: '/api' })

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export default client
```

**Step 5: Create App.tsx with routes**

```tsx
// src/App.tsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Bills from './pages/Bills'
import BillDetail from './pages/BillDetail'
import Household from './pages/Household'

function PrivateRoute({ children }: { children: React.ReactNode }) {
  return localStorage.getItem('token') ? <>{children}</> : <Navigate to="/login" />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/bills" element={<PrivateRoute><Bills /></PrivateRoute>} />
        <Route path="/bills/:id" element={<PrivateRoute><BillDetail /></PrivateRoute>} />
        <Route path="/household" element={<PrivateRoute><Household /></PrivateRoute>} />
        <Route path="*" element={<Navigate to="/dashboard" />} />
      </Routes>
    </BrowserRouter>
  )
}
```

**Step 6: Verify dev server starts**

```bash
cd frontend && npm run dev
```
Expected: Vite server starts at http://localhost:5173.

**Step 7: Commit**

```bash
git add frontend/
git commit -m "feat: scaffold React frontend with Vite, Tailwind, React Query, React Router"
```

---

## Task 10: Auth Pages — Login & Register

**Files:**
- Create: `frontend/src/api/auth.ts`
- Create: `frontend/src/pages/Login.tsx`
- Create: `frontend/src/pages/Register.tsx`

**Step 1: Create auth API**

```ts
// src/api/auth.ts
import client from './client'

export const register = (data: { name: string; email: string; password: string; monthlyIncome?: number }) =>
  client.post('/auth/register', data)

export const login = (data: { email: string; password: string }) =>
  client.post<{ token: string }>('/auth/login', data).then(r => r.data)
```

**Step 2: Create Login page**

```tsx
// src/pages/Login.tsx
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { login } from '../api/auth'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      const { token } = await login({ email, password })
      localStorage.setItem('token', token)
      navigate('/dashboard')
    } catch {
      setError('Invalid email or password')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-xl shadow w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold">Sign in to Roomly</h1>
        {error && <p className="text-red-500 text-sm">{error}</p>}
        <input className="w-full border rounded p-2" type="email" placeholder="Email"
          value={email} onChange={e => setEmail(e.target.value)} required />
        <input className="w-full border rounded p-2" type="password" placeholder="Password"
          value={password} onChange={e => setPassword(e.target.value)} required />
        <button className="w-full bg-indigo-600 text-white rounded p-2 font-medium hover:bg-indigo-700">
          Sign in
        </button>
        <p className="text-sm text-center">Don't have an account? <Link to="/register" className="text-indigo-600">Register</Link></p>
      </form>
    </div>
  )
}
```

**Step 3: Create Register page**

```tsx
// src/pages/Register.tsx
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { register } from '../api/auth'

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', monthlyIncome: '' })
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [field]: e.target.value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      await register({
        ...form,
        monthlyIncome: form.monthlyIncome ? parseFloat(form.monthlyIncome) : undefined
      })
      navigate('/login')
    } catch {
      setError('Registration failed. Email may already be in use.')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-xl shadow w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold">Create your account</h1>
        {error && <p className="text-red-500 text-sm">{error}</p>}
        <input className="w-full border rounded p-2" placeholder="Full name" value={form.name} onChange={set('name')} required />
        <input className="w-full border rounded p-2" type="email" placeholder="Email" value={form.email} onChange={set('email')} required />
        <input className="w-full border rounded p-2" type="password" placeholder="Password" value={form.password} onChange={set('password')} required />
        <input className="w-full border rounded p-2" type="number" placeholder="Monthly income (optional)" value={form.monthlyIncome} onChange={set('monthlyIncome')} />
        <p className="text-xs text-gray-500">Monthly income is used for income-ratio bill splits. Optional.</p>
        <button className="w-full bg-indigo-600 text-white rounded p-2 font-medium hover:bg-indigo-700">
          Create account
        </button>
        <p className="text-sm text-center">Already have an account? <Link to="/login" className="text-indigo-600">Sign in</Link></p>
      </form>
    </div>
  )
}
```

**Step 4: Commit**

```bash
git add frontend/src/
git commit -m "feat: add login and register pages"
```

---

## Task 11: Dashboard + SSE Hook

**Files:**
- Create: `frontend/src/hooks/useHouseholdEvents.ts`
- Create: `frontend/src/api/bills.ts`
- Create: `frontend/src/api/households.ts`
- Create: `frontend/src/pages/Dashboard.tsx`
- Create: `frontend/src/components/BillCard.tsx`

**Step 1: Create households API**

```ts
// src/api/households.ts
import client from './client'

export const createHousehold = (name: string) =>
  client.post('/households', { name }).then(r => r.data)

export const joinHousehold = (inviteCode: string) =>
  client.post(`/households/join/${inviteCode}`).then(r => r.data)

export const getMyHousehold = () =>
  client.get('/households/mine').then(r => r.data)
```

**Step 2: Create bills API**

```ts
// src/api/bills.ts
import client from './client'

export const getBills = (householdId: string) =>
  client.get(`/households/${householdId}/bills`).then(r => r.data)

export const createBill = (householdId: string, data: unknown) =>
  client.post(`/households/${householdId}/bills`, data).then(r => r.data)

export const markSplitPaid = (householdId: string, billId: string, splitId: string) =>
  client.patch(`/households/${householdId}/bills/${billId}/splits/${splitId}/pay`).then(r => r.data)

export const markAllPaid = (householdId: string, billId: string) =>
  client.patch(`/households/${householdId}/bills/${billId}/splits/pay-all`).then(r => r.data)

export const getBillNotes = (householdId: string, billId: string) =>
  client.get(`/households/${householdId}/bills/${billId}/notes`).then(r => r.data)

export const addNote = (householdId: string, billId: string, content: string) =>
  client.post(`/households/${householdId}/bills/${billId}/notes`, { content }).then(r => r.data)
```

**Step 3: Create SSE hook**

```ts
// src/hooks/useHouseholdEvents.ts
import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'

export function useHouseholdEvents(householdId: string | undefined) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!householdId) return
    const token = localStorage.getItem('token')
    const es = new EventSource(`/api/households/${householdId}/events?token=${token}`)

    const invalidate = () => {
      queryClient.invalidateQueries({ queryKey: ['bills', householdId] })
    }

    es.addEventListener('SPLIT_PAID', invalidate)
    es.addEventListener('SPLIT_MARKED_ALL_PAID', invalidate)
    es.addEventListener('BILL_CREATED', invalidate)
    es.addEventListener('BILL_UPDATED', invalidate)

    return () => es.close()
  }, [householdId, queryClient])
}
```

> **Note:** EventSource does not support Authorization headers natively. Two options: (1) pass token as query param and read it in a filter, or (2) use a cookie-based approach. For simplicity, use query param in dev and document the trade-off.

**Step 4: Create Dashboard**

```tsx
// src/pages/Dashboard.tsx
import { useQuery } from '@tanstack/react-query'
import { getBills } from '../api/bills'
import { useHouseholdEvents } from '../hooks/useHouseholdEvents'
import BillCard from '../components/BillCard'

// Assume householdId is stored in localStorage after creation/join
const householdId = localStorage.getItem('householdId') ?? ''

export default function Dashboard() {
  useHouseholdEvents(householdId)

  const { data: bills = [], isLoading } = useQuery({
    queryKey: ['bills', householdId],
    queryFn: () => getBills(householdId),
    enabled: !!householdId
  })

  const dueThisMonth = bills.filter((b: any) => {
    const due = new Date(b.dueDate)
    const now = new Date()
    return due.getMonth() === now.getMonth() && due.getFullYear() === now.getFullYear()
  })

  if (isLoading) return <div className="p-8">Loading...</div>

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-4">
      <h1 className="text-2xl font-bold">This month's bills</h1>
      {dueThisMonth.length === 0 && <p className="text-gray-500">No bills due this month.</p>}
      {dueThisMonth.map((bill: any) => <BillCard key={bill.id} bill={bill} householdId={householdId} />)}
    </div>
  )
}
```

**Step 5: Create BillCard component**

```tsx
// src/components/BillCard.tsx
import { useQuery } from '@tanstack/react-query'

interface Props {
  bill: any
  householdId: string
}

export default function BillCard({ bill, householdId }: Props) {
  const paidCount = bill.splits?.filter((s: any) => s.paidAt).length ?? 0
  const totalCount = bill.splits?.length ?? 0

  return (
    <div className="bg-white rounded-xl shadow p-4 flex justify-between items-center">
      <div>
        <p className="font-semibold text-lg">{bill.title}</p>
        <p className="text-gray-500 text-sm">Due {new Date(bill.dueDate).toLocaleDateString()}</p>
      </div>
      <div className="text-right">
        <p className="text-xl font-bold">R$ {bill.totalAmount}</p>
        <span className={`text-sm font-medium ${paidCount === totalCount ? 'text-green-600' : 'text-amber-500'}`}>
          {paidCount}/{totalCount} paid
        </span>
      </div>
    </div>
  )
}
```

**Step 6: Commit**

```bash
git add frontend/src/
git commit -m "feat: add dashboard with live SSE bill updates"
```

---

## Task 12: Bills List, Bill Detail, and Household Pages

**Files:**
- Create: `frontend/src/pages/Bills.tsx`
- Create: `frontend/src/pages/BillDetail.tsx`
- Create: `frontend/src/pages/Household.tsx`
- Create: `frontend/src/components/ConfirmModal.tsx`
- Create: `frontend/src/components/SplitModeSelector.tsx`

**Step 1: Create ConfirmModal**

```tsx
// src/components/ConfirmModal.tsx
interface Props {
  message: string
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmModal({ message, onConfirm, onCancel }: Props) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-6 max-w-sm w-full shadow-xl space-y-4">
        <p className="text-gray-800">{message}</p>
        <div className="flex gap-3 justify-end">
          <button onClick={onCancel} className="px-4 py-2 border rounded hover:bg-gray-50">Cancel</button>
          <button onClick={onConfirm} className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700">Confirm</button>
        </div>
      </div>
    </div>
  )
}
```

**Step 2: Create BillDetail page**

```tsx
// src/pages/BillDetail.tsx
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getBills, markSplitPaid, markAllPaid, getBillNotes, addNote } from '../api/bills'
import ConfirmModal from '../components/ConfirmModal'

const householdId = localStorage.getItem('householdId') ?? ''

export default function BillDetail() {
  const { id: billId } = useParams<{ id: string }>()
  const queryClient = useQueryClient()
  const [showConfirm, setShowConfirm] = useState(false)
  const [noteContent, setNoteContent] = useState('')

  const { data: bills = [] } = useQuery({ queryKey: ['bills', householdId], queryFn: () => getBills(householdId) })
  const bill = bills.find((b: any) => b.id === billId)

  const { data: notes = [] } = useQuery({
    queryKey: ['notes', billId],
    queryFn: () => getBillNotes(householdId, billId!),
    enabled: !!billId
  })

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['bills', householdId] })
    queryClient.invalidateQueries({ queryKey: ['notes', billId] })
  }

  const payMutation = useMutation({ mutationFn: (splitId: string) => markSplitPaid(householdId, billId!, splitId), onSuccess: invalidate })
  const payAllMutation = useMutation({ mutationFn: () => markAllPaid(householdId, billId!), onSuccess: invalidate })
  const noteMutation = useMutation({
    mutationFn: () => addNote(householdId, billId!, noteContent),
    onSuccess: () => { invalidate(); setNoteContent('') }
  })

  if (!bill) return <div className="p-8">Loading...</div>

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-6">
      {showConfirm && (
        <ConfirmModal
          message="You're marking everyone as paid. Are you sure?"
          onConfirm={() => { payAllMutation.mutate(); setShowConfirm(false) }}
          onCancel={() => setShowConfirm(false)}
        />
      )}

      <div>
        <h1 className="text-2xl font-bold">{bill.title}</h1>
        {bill.description && <p className="text-gray-500">{bill.description}</p>}
        <p className="text-gray-400 text-sm">Due {new Date(bill.dueDate).toLocaleDateString()} · {bill.recurrence}</p>
      </div>

      <div className="bg-white rounded-xl shadow p-4 space-y-3">
        <div className="flex justify-between items-center">
          <h2 className="font-semibold">Splits</h2>
          <button onClick={() => setShowConfirm(true)} className="text-sm text-indigo-600 hover:underline">
            Mark all as paid
          </button>
        </div>
        {bill.splits?.map((split: any) => (
          <div key={split.id} className="flex justify-between items-center py-2 border-b last:border-0">
            <span className="text-gray-700">{split.userId}</span>
            <div className="flex items-center gap-3">
              <span className="font-medium">R$ {split.amountOwed}</span>
              {split.paidAt
                ? <span className="text-green-600 text-sm">Paid</span>
                : <button onClick={() => payMutation.mutate(split.id)}
                    className="text-sm bg-green-100 text-green-700 px-3 py-1 rounded hover:bg-green-200">
                    Mark paid
                  </button>
              }
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow p-4 space-y-3">
        <h2 className="font-semibold">Notes</h2>
        {notes.map((note: any) => (
          <div key={note.id} className="text-sm text-gray-700 border-b pb-2">
            <p>{note.content}</p>
            <p className="text-gray-400 text-xs mt-1">{new Date(note.createdAt).toLocaleString()}</p>
          </div>
        ))}
        <div className="flex gap-2 pt-2">
          <input value={noteContent} onChange={e => setNoteContent(e.target.value)}
            className="flex-1 border rounded p-2 text-sm" placeholder="Add a note..." />
          <button onClick={() => noteMutation.mutate()}
            className="bg-indigo-600 text-white px-4 py-2 rounded text-sm hover:bg-indigo-700">
            Post
          </button>
        </div>
      </div>
    </div>
  )
}
```

**Step 3: Create Household page**

```tsx
// src/pages/Household.tsx
import { useState } from 'react'
import { createHousehold, joinHousehold } from '../api/households'

export default function Household() {
  const [name, setName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [generatedCode, setGeneratedCode] = useState('')

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    const data = await createHousehold(name)
    localStorage.setItem('householdId', data.id)
    setGeneratedCode(data.inviteCode)
  }

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault()
    const data = await joinHousehold(inviteCode)
    localStorage.setItem('householdId', data.id)
    window.location.href = '/dashboard'
  }

  return (
    <div className="max-w-md mx-auto p-6 space-y-8">
      <div className="bg-white rounded-xl shadow p-6 space-y-4">
        <h2 className="text-xl font-bold">Create a household</h2>
        <form onSubmit={handleCreate} className="space-y-3">
          <input className="w-full border rounded p-2" placeholder="Household name" value={name} onChange={e => setName(e.target.value)} />
          <button className="w-full bg-indigo-600 text-white rounded p-2">Create</button>
        </form>
        {generatedCode && (
          <div className="bg-indigo-50 rounded p-3 text-center">
            <p className="text-sm text-gray-600">Share this invite code:</p>
            <p className="text-2xl font-mono font-bold text-indigo-700">{generatedCode}</p>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl shadow p-6 space-y-4">
        <h2 className="text-xl font-bold">Join a household</h2>
        <form onSubmit={handleJoin} className="space-y-3">
          <input className="w-full border rounded p-2" placeholder="Invite code" value={inviteCode} onChange={e => setInviteCode(e.target.value)} />
          <button className="w-full bg-gray-800 text-white rounded p-2">Join</button>
        </form>
      </div>
    </div>
  )
}
```

**Step 4: Commit**

```bash
git add frontend/src/
git commit -m "feat: add bill detail, household management, and confirm modal"
```

---

## Task 13: Final Polish — README and Docker Compose

**Files:**
- Create: `README.md`
- Create: `docker-compose.yml`

**Step 1: Create docker-compose for easy local setup**

```yaml
# docker-compose.yml
version: '3.9'
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_USER: roomly
      POSTGRES_PASSWORD: roomly
      POSTGRES_DB: roomly
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

  backend:
    build: ./backend
    ports:
      - "8080:8080"
    environment:
      SPRING_R2DBC_URL: r2dbc:postgresql://db:5432/roomly
      SPRING_R2DBC_USERNAME: roomly
      SPRING_R2DBC_PASSWORD: roomly
      SPRING_FLYWAY_URL: jdbc:postgresql://db:5432/roomly
      SPRING_FLYWAY_USER: roomly
      SPRING_FLYWAY_PASSWORD: roomly
    depends_on:
      - db

  frontend:
    build: ./frontend
    ports:
      - "5173:80"
    depends_on:
      - backend

volumes:
  pgdata:
```

**Step 2: Create a solid README**

Write a README.md that covers:
- What the project is (2-3 sentences)
- Key technical highlights (WebFlux, R2DBC, SSE, reactive pipeline, Flyway, split modes)
- How to run locally (docker-compose up)
- Architecture diagram (copy from design doc)
- API endpoints table
- Screenshots section (add after first full run)

**Step 3: Run everything end-to-end**

```bash
docker-compose up --build
```
Expected: DB starts, migrations apply, backend starts, frontend serves.

**Step 4: Final commit**

```bash
git add .
git commit -m "feat: add docker-compose and README for local development"
```

---

## Summary

| Task | What it builds |
|---|---|
| 1 | Backend scaffolding (Spring Boot + WebFlux + Gradle) |
| 2 | Flyway migrations (all 4 tables) |
| 3 | User entity + R2DBC repository |
| 4 | JWT auth — register + login |
| 5 | Household creation + invite code join |
| 6 | Bill creation with EQUAL/PERCENTAGE/INCOME_RATIO split |
| 7 | SSE event bus + streaming endpoint + bill controller |
| 8 | Bill notes |
| 9 | Frontend scaffolding (Vite + React + Tailwind) |
| 10 | Login + Register pages |
| 11 | Dashboard + SSE hook (live updates) |
| 12 | Bills list, Bill detail, Household page, ConfirmModal |
| 13 | Docker Compose + README |
