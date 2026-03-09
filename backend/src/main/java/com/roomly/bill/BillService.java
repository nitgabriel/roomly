package com.roomly.bill;

import com.roomly.bill.dto.AddNoteRequest;
import com.roomly.bill.dto.CreateBillRequest;
import com.roomly.household.HouseholdMemberRepository;
import com.roomly.sse.BillEvent;
import com.roomly.sse.HouseholdEventBus;
import com.roomly.user.UserRepository;
import org.springframework.security.access.AccessDeniedException;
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

    // C1: require caller to be a member before listing bills
    public Flux<Bill> listBills(UUID householdId, UUID userId) {
        return requireMember(householdId, userId)
                .flatMapMany(m -> billRepository.findByHouseholdId(householdId));
    }

    public Mono<Bill> createBill(UUID householdId, UUID creatorId, CreateBillRequest req) {
        // C1: verify caller belongs to the household before creating a bill
        return requireMember(householdId, creatorId)
                .flatMap(m -> createBillInternal(householdId, creatorId, req));
    }

    private Mono<Bill> createBillInternal(UUID householdId, UUID creatorId, CreateBillRequest req) {
        // I3: validate percentages before touching the DB
        if ("PERCENTAGE".equals(req.splitMode())) {
            if (req.percentages() == null || req.percentages().isEmpty()) {
                return Mono.error(new IllegalArgumentException(
                        "Percentages map is required for PERCENTAGE split mode"));
            }
            BigDecimal sum = req.percentages().values().stream()
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            if (sum.compareTo(new BigDecimal("100")) != 0) {
                return Mono.error(new IllegalArgumentException(
                        "Percentages must sum to 100, got " + sum));
            }
        }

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

    // C2: verify caller belongs to the household before mutating splits
    public Mono<BillSplit> markSplitPaid(UUID splitId, UUID paidByUserId) {
        return splitRepository.findById(splitId)
                .flatMap(split -> billRepository.findById(split.billId())
                        .flatMap(bill -> requireMember(bill.householdId(), paidByUserId)
                                .flatMap(m -> {
                                    var updated = new BillSplit(split.id(), split.billId(), split.userId(),
                                            split.amountOwed(), OffsetDateTime.now(), paidByUserId, split.note());
                                    return splitRepository.save(updated)
                                            .doOnSuccess(u -> eventBus.publish(bill.householdId(),
                                                    new BillEvent("SPLIT_PAID", bill.id(), u.id(), paidByUserId, OffsetDateTime.now())));
                                })));
    }

    // C2: same for mark-all
    public Mono<List<BillSplit>> markAllSplitsPaid(UUID billId, UUID paidByUserId) {
        return billRepository.findById(billId)
                .flatMap(bill -> requireMember(bill.householdId(), paidByUserId)
                        .flatMap(m -> splitRepository.findByBillId(billId)
                                .map(split -> new BillSplit(split.id(), split.billId(), split.userId(),
                                        split.amountOwed(), OffsetDateTime.now(), paidByUserId, split.note()))
                                .collectList()
                                .flatMap(splits -> splitRepository.saveAll(splits).collectList())
                                .doOnSuccess(splits -> eventBus.publish(bill.householdId(),
                                        new BillEvent("SPLIT_MARKED_ALL_PAID", bill.id(), null, paidByUserId, OffsetDateTime.now())))));
    }

    // C1: notes also require membership
    public Mono<BillNote> addNote(UUID billId, UUID householdId, UUID userId, String content) {
        return requireMember(householdId, userId)
                .flatMap(m -> {
                    var note = new BillNote(null, billId, userId, content, null);
                    return billNoteRepository.save(note);
                });
    }

    public Flux<BillNote> getNotes(UUID billId, UUID householdId, UUID userId) {
        return requireMember(householdId, userId)
                .flatMapMany(m -> billNoteRepository.findByBillIdOrderByCreatedAtAsc(billId));
    }

    private Mono<com.roomly.household.HouseholdMember> requireMember(UUID householdId, UUID userId) {
        return memberRepository.findByHouseholdIdAndUserId(householdId, userId)
                .switchIfEmpty(Mono.error(new AccessDeniedException("Not a member of this household")));
    }
}
