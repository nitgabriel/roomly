package com.roomly.bill;

import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import reactor.core.publisher.Flux;
import java.util.UUID;

public interface BillSplitRepository extends ReactiveCrudRepository<BillSplit, UUID> {
    Flux<BillSplit> findByBillId(UUID billId);
}
