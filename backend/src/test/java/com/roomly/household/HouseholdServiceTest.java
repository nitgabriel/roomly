package com.roomly.household;

import com.roomly.user.User;
import com.roomly.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.math.BigDecimal;
import java.util.UUID;

import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class HouseholdServiceTest {

    @Mock HouseholdRepository householdRepository;
    @Mock HouseholdMemberRepository memberRepository;
    @Mock UserRepository userRepository;

    @InjectMocks HouseholdService householdService;

    @Test
    void getMembersReturnsNameAndRole() {
        UUID householdId = UUID.randomUUID();
        UUID requesterId = UUID.randomUUID();
        UUID memberId2 = UUID.randomUUID();

        var requesterMember = new HouseholdMember(UUID.randomUUID(), householdId, requesterId, "OWNER", null);
        var member2 = new HouseholdMember(UUID.randomUUID(), householdId, memberId2, "MEMBER", null);

        var user1 = new User(requesterId, "Alice", "alice@test.com", "hash", BigDecimal.ZERO, null);
        var user2 = new User(memberId2, "Bob", "bob@test.com", "hash", BigDecimal.ZERO, null);

        when(memberRepository.findByHouseholdIdAndUserId(householdId, requesterId)).thenReturn(Mono.just(requesterMember));
        when(memberRepository.findByHouseholdId(householdId)).thenReturn(Flux.just(requesterMember, member2));
        when(userRepository.findById(requesterId)).thenReturn(Mono.just(user1));
        when(userRepository.findById(memberId2)).thenReturn(Mono.just(user2));

        StepVerifier.create(householdService.getMembers(householdId, requesterId))
                .expectNextMatches(r -> r.name().equals("Alice") && r.role().equals("OWNER"))
                .expectNextMatches(r -> r.name().equals("Bob") && r.role().equals("MEMBER"))
                .verifyComplete();
    }
}
