package com.roomly.household;

import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import reactor.core.publisher.Mono;
import java.util.UUID;

public interface HouseholdRepository extends ReactiveCrudRepository<Household, UUID> {
    Mono<Household> findByInviteCode(String inviteCode);
}
