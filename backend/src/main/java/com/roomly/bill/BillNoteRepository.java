package com.roomly.bill;

import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import reactor.core.publisher.Flux;
import java.util.UUID;

public interface BillNoteRepository extends ReactiveCrudRepository<BillNote, UUID> {
    Flux<BillNote> findByBillIdOrderByCreatedAtAsc(UUID billId);
}
