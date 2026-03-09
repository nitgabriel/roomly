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
