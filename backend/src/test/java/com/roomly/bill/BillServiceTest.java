package com.roomly.bill;

import com.roomly.bill.dto.CreateBillRequest;
import com.roomly.household.HouseholdMember;
import com.roomly.household.HouseholdMemberRepository;
import com.roomly.sse.HouseholdEventBus;
import com.roomly.user.User;
import com.roomly.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BillServiceTest {

    @Mock BillRepository billRepository;
    @Mock BillSplitRepository splitRepository;
    @Mock BillNoteRepository billNoteRepository;
    @Mock HouseholdMemberRepository memberRepository;
    @Mock UserRepository userRepository;
    @Mock HouseholdEventBus eventBus;

    @InjectMocks BillService billService;

    @Test
    void equalSplitDividesEvenly() {
        UUID householdId = UUID.randomUUID();
        UUID user1 = UUID.randomUUID();
        UUID user2 = UUID.randomUUID();

        var member1 = new HouseholdMember(UUID.randomUUID(), householdId, user1, "OWNER", null);
        var member2 = new HouseholdMember(UUID.randomUUID(), householdId, user2, "MEMBER", null);

        UUID billId = UUID.randomUUID();
        var savedBill = new Bill(billId, householdId, "Rent", null, LocalDate.now().plusDays(5),
                "ONCE", new BigDecimal("1000.00"), "EQUAL", user1, null);

        when(memberRepository.findByHouseholdIdAndUserId(householdId, user1)).thenReturn(Mono.just(member1));
        when(memberRepository.findByHouseholdId(householdId)).thenReturn(Flux.just(member1, member2));
        when(billRepository.save(any())).thenReturn(Mono.just(savedBill));

        ArgumentCaptor<Iterable<BillSplit>> splitsCaptor = ArgumentCaptor.forClass(Iterable.class);
        when(splitRepository.saveAll(splitsCaptor.capture())).thenAnswer(inv -> Flux.fromIterable(inv.getArgument(0)));

        var req = new CreateBillRequest("Rent", null, LocalDate.now().plusDays(5),
                "ONCE", new BigDecimal("1000.00"), "EQUAL", null);

        StepVerifier.create(billService.createBill(householdId, user1, req))
                .expectNextMatches(bill -> bill.id().equals(billId))
                .verifyComplete();

        var splits = (java.util.List<BillSplit>) splitsCaptor.getValue();
        assertThat(splits).hasSize(2);
        assertThat(splits).allMatch(s -> s.amountOwed().compareTo(new BigDecimal("500.00")) == 0);
    }

    @Test
    void percentageSplitStoresPercentageOnEachSplit() {
        UUID householdId = UUID.randomUUID();
        UUID user1 = UUID.randomUUID();
        UUID user2 = UUID.randomUUID();

        var member1 = new HouseholdMember(UUID.randomUUID(), householdId, user1, "OWNER", null);
        var member2 = new HouseholdMember(UUID.randomUUID(), householdId, user2, "MEMBER", null);

        UUID billId = UUID.randomUUID();
        var savedBill = new Bill(billId, householdId, "Rent", null, LocalDate.now().plusDays(5),
                "ONCE", new BigDecimal("1000.00"), "PERCENTAGE", user1, null);

        when(memberRepository.findByHouseholdIdAndUserId(householdId, user1)).thenReturn(Mono.just(member1));
        when(memberRepository.findByHouseholdId(householdId)).thenReturn(Flux.just(member1, member2));
        when(billRepository.save(any())).thenReturn(Mono.just(savedBill));

        ArgumentCaptor<Iterable<BillSplit>> splitsCaptor = ArgumentCaptor.forClass(Iterable.class);
        when(splitRepository.saveAll(splitsCaptor.capture())).thenAnswer(inv -> Flux.fromIterable(inv.getArgument(0)));

        var percentages = new java.util.HashMap<UUID, BigDecimal>();
        percentages.put(user1, new BigDecimal("70"));
        percentages.put(user2, new BigDecimal("30"));

        var req = new CreateBillRequest("Rent", null, LocalDate.now().plusDays(5),
                "ONCE", new BigDecimal("1000.00"), "PERCENTAGE", percentages);

        StepVerifier.create(billService.createBill(householdId, user1, req))
                .expectNextMatches(bill -> bill.id().equals(billId))
                .verifyComplete();

        var splits = (java.util.List<BillSplit>) splitsCaptor.getValue();
        assertThat(splits).hasSize(2);
        assertThat(splits).anyMatch(s -> s.userId().equals(user1)
                && s.amountOwed().compareTo(new BigDecimal("700.00")) == 0
                && s.percentage().compareTo(new BigDecimal("70")) == 0);
        assertThat(splits).anyMatch(s -> s.userId().equals(user2)
                && s.amountOwed().compareTo(new BigDecimal("300.00")) == 0
                && s.percentage().compareTo(new BigDecimal("30")) == 0);
    }

    @Test
    void updateBillAmountRecalculatesPercentageSplitsCorrectly() {
        UUID householdId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        UUID user2 = UUID.randomUUID();
        UUID billId = UUID.randomUUID();

        var member = new HouseholdMember(UUID.randomUUID(), householdId, userId, "OWNER", null);
        var member2 = new HouseholdMember(UUID.randomUUID(), householdId, user2, "MEMBER", null);

        var existingBill = new Bill(billId, householdId, "Rent", null, LocalDate.now(),
                "ONCE", new BigDecimal("1000.00"), "PERCENTAGE", userId, null);
        var updatedBill = new Bill(billId, householdId, "Rent", null, LocalDate.now(),
                "ONCE", new BigDecimal("2000.00"), "PERCENTAGE", userId, null);

        // Existing splits with stored percentages (70/30)
        var split1 = new BillSplit(UUID.randomUUID(), billId, userId,
                new BigDecimal("700.00"), null, null, null, new BigDecimal("70"));
        var split2 = new BillSplit(UUID.randomUUID(), billId, user2,
                new BigDecimal("300.00"), null, null, null, new BigDecimal("30"));

        when(memberRepository.findByHouseholdIdAndUserId(householdId, userId)).thenReturn(Mono.just(member));
        when(billRepository.findById(billId)).thenReturn(Mono.just(existingBill));
        when(billRepository.save(any())).thenReturn(Mono.just(updatedBill));
        when(memberRepository.findByHouseholdId(householdId)).thenReturn(Flux.just(member, member2));
        // First call: returns existing splits (for ID collection + recomputation).
        // Second call (post-delete in buggy code): returns empty, simulating deleted rows.
        when(splitRepository.findByBillId(billId)).thenReturn(Flux.just(split1, split2));
        when(splitRepository.deleteAllById(any(Iterable.class))).thenReturn(Mono.empty());

        ArgumentCaptor<Iterable<BillSplit>> splitsCaptor = ArgumentCaptor.forClass(Iterable.class);
        when(splitRepository.saveAll(splitsCaptor.capture())).thenAnswer(inv -> Flux.fromIterable(inv.getArgument(0)));

        var req = new com.roomly.bill.dto.UpdateBillRequest(null, null, null, new BigDecimal("2000.00"));

        StepVerifier.create(billService.updateBill(billId, householdId, userId, req))
                .expectNextMatches(b -> b.id().equals(billId))
                .verifyComplete();

        var splits = (java.util.List<BillSplit>) splitsCaptor.getValue();
        assertThat(splits).hasSize(2);
        assertThat(splits).anyMatch(s -> s.userId().equals(userId)
                && s.amountOwed().compareTo(new BigDecimal("1400.00")) == 0
                && s.percentage().compareTo(new BigDecimal("70")) == 0);
        assertThat(splits).anyMatch(s -> s.userId().equals(user2)
                && s.amountOwed().compareTo(new BigDecimal("600.00")) == 0
                && s.percentage().compareTo(new BigDecimal("30")) == 0);
    }

    @Test
    void recurringPercentageBillReplicatesWithStoredPercentages() throws Exception {
        UUID householdId = UUID.randomUUID();
        UUID user1 = UUID.randomUUID();
        UUID user2 = UUID.randomUUID();

        UUID originalBillId = UUID.randomUUID();
        UUID newBillId = UUID.randomUUID();

        var originalBill = new Bill(originalBillId, householdId, "Rent", null,
                LocalDate.of(2026, 1, 1), "MONTHLY", new BigDecimal("1000.00"), "PERCENTAGE", user1, null);

        var split1 = new BillSplit(UUID.randomUUID(), originalBillId, user1,
                new BigDecimal("700.00"), OffsetDateTime.now(), user1, null, new BigDecimal("70"));
        var split2 = new BillSplit(UUID.randomUUID(), originalBillId, user2,
                new BigDecimal("300.00"), OffsetDateTime.now(), user1, null, new BigDecimal("30"));

        var newBill = new Bill(newBillId, householdId, "Rent", null,
                LocalDate.of(2026, 2, 1), "MONTHLY", new BigDecimal("1000.00"), "PERCENTAGE", user1, null);

        var member1 = new HouseholdMember(UUID.randomUUID(), householdId, user1, "OWNER", null);
        var member2 = new HouseholdMember(UUID.randomUUID(), householdId, user2, "MEMBER", null);

        when(memberRepository.findByHouseholdId(householdId)).thenReturn(Flux.just(member1, member2));
        when(splitRepository.findByBillId(originalBillId)).thenReturn(Flux.just(split1, split2));
        when(billRepository.save(any())).thenReturn(Mono.just(newBill));

        ArgumentCaptor<Iterable<BillSplit>> splitsCaptor = ArgumentCaptor.forClass(Iterable.class);
        when(splitRepository.saveAll(splitsCaptor.capture())).thenAnswer(inv -> Flux.fromIterable(inv.getArgument(0)));

        var method = BillService.class.getDeclaredMethod("replicateBill", Bill.class);
        method.setAccessible(true);

        @SuppressWarnings("unchecked")
        var result = (reactor.core.publisher.Mono<Bill>) method.invoke(billService, originalBill);

        StepVerifier.create(result)
                .expectNextMatches(b -> b.id().equals(newBillId))
                .verifyComplete();

        var splits = (java.util.List<BillSplit>) splitsCaptor.getValue();
        assertThat(splits).hasSize(2);
        assertThat(splits).anyMatch(s -> s.userId().equals(user1)
                && s.amountOwed().compareTo(new BigDecimal("700.00")) == 0
                && s.percentage().compareTo(new BigDecimal("70")) == 0);
        assertThat(splits).anyMatch(s -> s.userId().equals(user2)
                && s.amountOwed().compareTo(new BigDecimal("300.00")) == 0
                && s.percentage().compareTo(new BigDecimal("30")) == 0);
    }
}
