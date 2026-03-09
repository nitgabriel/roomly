package com.roomly.sse;

import org.springframework.http.MediaType;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

import java.util.UUID;

@RestController
@RequestMapping("/households")
public class SseController {

    private final HouseholdEventBus eventBus;

    public SseController(HouseholdEventBus eventBus) {
        this.eventBus = eventBus;
    }

    @GetMapping(value = "/{householdId}/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<ServerSentEvent<BillEvent>> streamEvents(@PathVariable UUID householdId,
                                                          Authentication auth) {
        return eventBus.subscribe(householdId)
                .map(event -> ServerSentEvent.<BillEvent>builder()
                        .event(event.type())
                        .data(event)
                        .build());
    }
}
