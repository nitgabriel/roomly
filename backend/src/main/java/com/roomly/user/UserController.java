package com.roomly.user;

import com.roomly.user.dto.UpdateProfileRequest;
import com.roomly.user.dto.UserProfileResponse;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

import java.util.UUID;

@RestController
@RequestMapping("/users")
public class UserController {

    private final UserRepository userRepository;

    public UserController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping("/me")
    public Mono<UserProfileResponse> getMe(Authentication auth) {
        return userRepository.findById(UUID.fromString(auth.getName()))
                .map(u -> new UserProfileResponse(u.id(), u.name(), u.email(), u.monthlyIncome()));
    }

    @PatchMapping("/me")
    public Mono<UserProfileResponse> updateMe(@Valid @RequestBody UpdateProfileRequest req,
                                               Authentication auth) {
        return userRepository.findById(UUID.fromString(auth.getName()))
                .flatMap(u -> {
                    var updated = new User(
                            u.id(),
                            req.name() != null ? req.name() : u.name(),
                            u.email(),
                            u.passwordHash(),
                            req.monthlyIncome() != null ? req.monthlyIncome() : u.monthlyIncome(),
                            u.createdAt()
                    );
                    return userRepository.save(updated);
                })
                .map(u -> new UserProfileResponse(u.id(), u.name(), u.email(), u.monthlyIncome()));
    }
}
