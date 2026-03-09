package com.roomly.bill;

import com.roomly.bill.dto.CreateBillRequest;
import com.roomly.bill.dto.AddNoteRequest;
import com.roomly.household.HouseholdMemberRepository;
import com.roomly.sse.BillEvent;
import com.roomly.sse.HouseholdEventBus;
import com.roomly.user.UserRepository;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class BillService {

    private final BillRepository billRepository;
    private final BillSplitRepository splitRepository;
    private final BillNoteRepository billNoteRepository;
    private final HouseholdMemberRepository memberRepository;
    private final UserRepository userRepository;
    private final HouseholdEventBus eventBus;

    public BillService(BillRepository billRepository, BillSplitRepository splitRepository,
                       BillNoteRepository billNoteRepository,
                       HouseholdMemberRepository memberRepository, UserRepository userRepository,
                       HouseholdEventBus eventBus) {
        this.billRepository = billRepository;
        this.splitRepository = splitRepository;
        this.billNoteRepository = billNoteRepository;
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
        this.eventBus = eventBus;
    }

    public Flux<Bill> listBills(UUID householdId) {
        return billRepository.findByHouseholdId(householdId);
    }

    public Mono<Bill> createBill(UUID householdId, UUID creatorId, CreateBillRequest req) {
        var bill = new Bill(null, householdId, req.title(), req.description(), req.dueDate(),
                req.recurrence(), req.totalAmount(), req.splitMode(), creatorId, null);

        return billRepository.save(bill)
                .flatMap(saved -> computeSplits(saved, req)
                        .collectList()
                        .flatMapMany(splits -> splitRepository.saveAll(splits))
                        .then(Mono.just(saved)))
                .doOnSuccess(saved -> eventBus.publish(householdId,
                        new BillEvent("BILL_CREATED", saved.id(), null, creatorId, OffsetDateTime.now())));
    }

    private Flux<BillSplit> computeSplits(Bill bill, CreateBillRequest req) {
        return memberRepository.findByHouseholdId(bill.householdId())
                .collectList()
                .flatMapMany(members -> switch (req.splitMode()) {
                    case "EQUAL" -> computeEqual(bill, members);
                    case "PERCENTAGE" -> computePercentage(bill, members, req);
                    case "INCOME_RATIO" -> computeIncomeRatio(bill, members);
                    default -> Flux.error(new IllegalArgumentException("Unknown split mode: " + req.splitMode()));
                });
    }

    private Flux<BillSplit> computeEqual(Bill bill, List<com.roomly.household.HouseholdMember> members) {
        BigDecimal each = bill.totalAmount().divide(BigDecimal.valueOf(members.size()), 2, RoundingMode.HALF_UP);
        return Flux.fromIterable(members)
                .map(m -> new BillSplit(null, bill.id(), m.userId(), each, null, null, null));
    }

    private Flux<BillSplit> computePercentage(Bill bill, List<com.roomly.household.HouseholdMember> members, CreateBillRequest req) {
        return Flux.fromIterable(members)
                .map(m -> {
                    BigDecimal pct = req.percentages().getOrDefault(m.userId(), BigDecimal.ZERO);
                    BigDecimal amount = bill.totalAmount().multiply(pct).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
                    return new BillSplit(null, bill.id(), m.userId(), amount, null, null, null);
                });
    }

    private Flux<BillSplit> computeIncomeRatio(Bill bill, List<com.roomly.household.HouseholdMember> members) {
        return Flux.fromIterable(members)
                .flatMap(m -> userRepository.findById(m.userId()))
                .collectList()
                .flatMapMany(users -> {
                    BigDecimal totalIncome = users.stream()
                            .map(u -> u.monthlyIncome() != null ? u.monthlyIncome() : BigDecimal.ZERO)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);

                    return Flux.fromIterable(users).map(u -> {
                        BigDecimal income = u.monthlyIncome() != null ? u.monthlyIncome() : BigDecimal.ZERO;
                        BigDecimal ratio = totalIncome.compareTo(BigDecimal.ZERO) == 0
                                ? BigDecimal.ONE.divide(BigDecimal.valueOf(users.size()), 10, RoundingMode.HALF_UP)
                                : income.divide(totalIncome, 10, RoundingMode.HALF_UP);
                        BigDecimal amount = bill.totalAmount().multiply(ratio).setScale(2, RoundingMode.HALF_UP);
                        return new BillSplit(null, bill.id(), u.id(), amount, null, null, null);
                    });
                });
    }

    public Mono<BillSplit> markSplitPaid(UUID splitId, UUID paidByUserId) {
        return splitRepository.findById(splitId)
                .flatMap(split -> {
                    var updated = new BillSplit(split.id(), split.billId(), split.userId(),
                            split.amountOwed(), OffsetDateTime.now(), paidByUserId, split.note());
                    return splitRepository.save(updated);
                })
                .flatMap(updated -> billRepository.findById(updated.billId())
                        .doOnNext(bill -> eventBus.publish(bill.householdId(),
                                new BillEvent("SPLIT_PAID", bill.id(), updated.id(), paidByUserId, OffsetDateTime.now())))
                        .thenReturn(updated));
    }

    public Mono<BillNote> addNote(UUID billId, UUID userId, String content) {
        var note = new BillNote(null, billId, userId, content, null);
        return billNoteRepository.save(note);
    }

    public Flux<BillNote> getNotes(UUID billId) {
        return billNoteRepository.findByBillIdOrderByCreatedAtAsc(billId);
    }

    public Mono<List<BillSplit>> markAllSplitsPaid(UUID billId, UUID paidByUserId) {
        return splitRepository.findByBillId(billId)
                .map(split -> new BillSplit(split.id(), split.billId(), split.userId(),
                        split.amountOwed(), OffsetDateTime.now(), paidByUserId, split.note()))
                .collectList()
                .flatMap(splits -> splitRepository.saveAll(splits).collectList())
                .flatMap(splits -> billRepository.findById(billId)
                        .doOnNext(bill -> eventBus.publish(bill.householdId(),
                                new BillEvent("SPLIT_MARKED_ALL_PAID", bill.id(), null, paidByUserId, OffsetDateTime.now())))
                        .thenReturn(splits));
    }
}
