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
