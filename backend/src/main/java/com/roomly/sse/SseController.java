package com.roomly.sse;

import com.roomly.household.HouseholdMemberRepository;
import org.springframework.http.MediaType;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

@RestController
@RequestMapping("/households")
public class SseController {

    private final HouseholdEventBus eventBus;
    private final HouseholdMemberRepository memberRepository;

    public SseController(HouseholdEventBus eventBus, HouseholdMemberRepository memberRepository) {
        this.eventBus = eventBus;
        this.memberRepository = memberRepository;
    }

    @GetMapping(value = "/{householdId}/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<ServerSentEvent<BillEvent>> streamEvents(@PathVariable UUID householdId,
                                                          Authentication auth) {
        UUID userId = UUID.fromString(auth.getName());
        // C4: verify caller is a member before opening the SSE stream
        return memberRepository.findByHouseholdIdAndUserId(householdId, userId)
                .switchIfEmpty(Mono.error(new AccessDeniedException("Not a member of this household")))
                .flatMapMany(m -> eventBus.subscribe(householdId)
                        .map(event -> ServerSentEvent.<BillEvent>builder()
                                .event(event.type())
                                .data(event)
                                .build()));
    }
}
