package com.roomly.household;

import com.roomly.household.dto.CreateHouseholdRequest;
import com.roomly.household.dto.HouseholdResponse;
import com.roomly.household.dto.MemberResponse;
import com.roomly.user.UserRepository;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

@Service
public class HouseholdService {

    private final HouseholdRepository householdRepository;
    private final HouseholdMemberRepository memberRepository;
    private final UserRepository userRepository;

    public HouseholdService(HouseholdRepository householdRepository, HouseholdMemberRepository memberRepository, UserRepository userRepository) {
        this.householdRepository = householdRepository;
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
    }

    public Mono<HouseholdResponse> create(CreateHouseholdRequest req, UUID ownerId) {
        String inviteCode = UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();
        var household = new Household(null, req.name(), inviteCode, ownerId, null);
        return householdRepository.save(household)
                .flatMap(saved -> {
                    var member = new HouseholdMember(null, saved.id(), ownerId, "OWNER", null);
                    return memberRepository.save(member).thenReturn(saved);
                })
                .map(h -> new HouseholdResponse(h.id(), h.name(), h.inviteCode()));
    }

    public Mono<HouseholdResponse> getById(UUID householdId, UUID requesterId) {
        return memberRepository.findByHouseholdIdAndUserId(householdId, requesterId)
                .switchIfEmpty(Mono.error(new org.springframework.security.access.AccessDeniedException("Not a member")))
                .flatMap(m -> householdRepository.findById(householdId))
                .map(h -> new HouseholdResponse(h.id(), h.name(), h.inviteCode()));
    }

    public Mono<HouseholdResponse> getByUserId(UUID userId) {
        return memberRepository.findByUserId(userId)
                .flatMap(member -> householdRepository.findById(member.householdId()))
                .map(h -> new HouseholdResponse(h.id(), h.name(), h.inviteCode()));
    }

    public Mono<HouseholdResponse> regenerateInviteCode(UUID householdId, UUID requesterId) {
        // Only the OWNER can regenerate the invite code
        return memberRepository.findByHouseholdIdAndUserId(householdId, requesterId)
                .switchIfEmpty(Mono.error(new org.springframework.security.access.AccessDeniedException("Not a member")))
                .flatMap(member -> {
                    if (!"OWNER".equals(member.role())) {
                        return Mono.error(new org.springframework.security.access.AccessDeniedException("Only the owner can regenerate the invite code"));
                    }
                    String newCode = UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();
                    return householdRepository.findById(householdId)
                            .flatMap(h -> {
                                var updated = new Household(h.id(), h.name(), newCode, h.createdBy(), h.createdAt());
                                return householdRepository.save(updated);
                            })
                            .map(h -> new HouseholdResponse(h.id(), h.name(), h.inviteCode()));
                });
    }

    public Flux<MemberResponse> getMembers(UUID householdId, UUID requesterId) {
        return memberRepository.findByHouseholdIdAndUserId(householdId, requesterId)
                .switchIfEmpty(Mono.error(new org.springframework.security.access.AccessDeniedException("Not a member")))
                .flatMapMany(m -> memberRepository.findByHouseholdId(householdId))
                .flatMap(m -> userRepository.findById(m.userId())
                        .map(u -> new MemberResponse(u.id(), u.name(), m.role())));
    }

    public Mono<HouseholdResponse> join(String inviteCode, UUID userId) {
        return householdRepository.findByInviteCode(inviteCode)
                .switchIfEmpty(Mono.error(new IllegalArgumentException("Invalid invite code")))
                .flatMap(household -> memberRepository
                        .findByHouseholdIdAndUserId(household.id(), userId)
                        .<HouseholdResponse>flatMap(existing -> Mono.error(
                                new IllegalArgumentException("Already a member of this household")))
                        .switchIfEmpty(Mono.defer(() -> {
                            var member = new HouseholdMember(null, household.id(), userId, "MEMBER", null);
                            return memberRepository.save(member)
                                    .thenReturn(new HouseholdResponse(household.id(), household.name(), household.inviteCode()));
                        })));
    }
}
