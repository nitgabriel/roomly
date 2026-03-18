package com.roomly.household;

import com.roomly.household.dto.CreateHouseholdRequest;
import com.roomly.household.dto.HouseholdResponse;
import com.roomly.household.dto.MemberResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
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
    public Mono<HouseholdResponse> create(@Valid @RequestBody CreateHouseholdRequest req, Authentication auth) {
        return householdService.create(req, UUID.fromString(auth.getName()));
    }

    @GetMapping("/mine")
    public Mono<HouseholdResponse> mine(Authentication auth) {
        return householdService.getByUserId(UUID.fromString(auth.getName()));
    }

    @GetMapping("/{householdId}")
    public Mono<HouseholdResponse> getById(@PathVariable UUID householdId, Authentication auth) {
        return householdService.getById(householdId, UUID.fromString(auth.getName()));
    }

    @PostMapping("/{householdId}/regenerate-code")
    public Mono<HouseholdResponse> regenerateCode(@PathVariable UUID householdId, Authentication auth) {
        return householdService.regenerateInviteCode(householdId, UUID.fromString(auth.getName()));
    }

    @PostMapping("/join/{inviteCode}")
    public Mono<HouseholdResponse> join(@PathVariable String inviteCode, Authentication auth) {
        return householdService.join(inviteCode, UUID.fromString(auth.getName()));
    }

    @GetMapping("/{householdId}/members")
    public Flux<MemberResponse> getMembers(@PathVariable UUID householdId, Authentication auth) {
        return householdService.getMembers(householdId, UUID.fromString(auth.getName()));
    }
}
