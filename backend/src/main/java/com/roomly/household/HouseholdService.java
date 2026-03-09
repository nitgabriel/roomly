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
                    var member = new HouseholdMember(null, saved.id(), ownerId, "OWNER", null);
                    return memberRepository.save(member).thenReturn(saved);
                })
                .map(h -> new HouseholdResponse(h.id(), h.name(), h.inviteCode()));
    }

    public Mono<HouseholdResponse> getByUserId(UUID userId) {
        return memberRepository.findByUserId(userId)
                .flatMap(member -> householdRepository.findById(member.householdId()))
                .map(h -> new HouseholdResponse(h.id(), h.name(), h.inviteCode()));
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
