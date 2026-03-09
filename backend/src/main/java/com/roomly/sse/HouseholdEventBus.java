package com.roomly.sse;

import org.springframework.stereotype.Component;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Sinks;

import java.util.concurrent.ConcurrentHashMap;
import java.util.UUID;

@Component
public class HouseholdEventBus {

    private final ConcurrentHashMap<UUID, Sinks.Many<BillEvent>> sinks = new ConcurrentHashMap<>();

    public void publish(UUID householdId, BillEvent event) {
        Sinks.Many<BillEvent> sink = sinks.get(householdId);
        if (sink != null) {
            sink.tryEmitNext(event);
        }
    }

    public Flux<BillEvent> subscribe(UUID householdId) {
        Sinks.Many<BillEvent> sink = sinks.computeIfAbsent(householdId,
                id -> Sinks.many().multicast().onBackpressureBuffer());
        return sink.asFlux();
    }

    public void cleanup(UUID householdId) {
        sinks.remove(householdId);
    }
}
