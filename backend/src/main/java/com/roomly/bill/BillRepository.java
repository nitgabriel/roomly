package com.roomly.bill;

import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import reactor.core.publisher.Flux;
import java.util.UUID;

public interface BillRepository extends ReactiveCrudRepository<Bill, UUID> {
    Flux<Bill> findByHouseholdId(UUID householdId);
}
