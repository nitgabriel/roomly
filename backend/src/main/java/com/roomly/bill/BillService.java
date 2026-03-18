package com.roomly.bill;

import com.roomly.bill.dto.AddNoteRequest;
import com.roomly.bill.dto.CreateBillRequest;
import com.roomly.bill.dto.UpdateBillRequest;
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
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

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

    public Flux<Bill> listBills(UUID householdId, UUID userId) {
        return requireMember(householdId, userId)
                .flatMapMany(m -> billRepository.findByHouseholdId(householdId));
    }

    public Mono<Bill> createBill(UUID householdId, UUID creatorId, CreateBillRequest req) {
        return requireMember(householdId, creatorId)
                .flatMap(m -> createBillInternal(householdId, creatorId, req));
    }

    private Mono<Bill> createBillInternal(UUID householdId, UUID creatorId, CreateBillRequest req) {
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

    // B1: get splits for a bill (membership-checked)
    public Flux<BillSplit> getSplits(UUID billId, UUID householdId, UUID userId) {
        return requireMember(householdId, userId)
                .flatMapMany(m -> splitRepository.findByBillId(billId));
    }

    // B3: update bill fields; if totalAmount changes, recalculate splits
    public Mono<Bill> updateBill(UUID billId, UUID householdId, UUID userId, UpdateBillRequest req) {
        return requireMember(householdId, userId)
                .flatMap(m -> billRepository.findById(billId))
                .flatMap(existing -> {
                    var updated = new Bill(
                            existing.id(),
                            existing.householdId(),
                            req.title() != null ? req.title() : existing.title(),
                            req.description() != null ? req.description() : existing.description(),
                            req.dueDate() != null ? req.dueDate() : existing.dueDate(),
                            existing.recurrence(),
                            req.totalAmount() != null ? req.totalAmount() : existing.totalAmount(),
                            existing.splitMode(),
                            existing.createdBy(),
                            existing.createdAt()
                    );

                    Mono<Bill> saveBill = billRepository.save(updated);

                    if (req.totalAmount() != null && req.totalAmount().compareTo(existing.totalAmount()) != 0) {
                        // Amount changed — recalculate splits.
                        // Collect the existing splits in full first so their IDs and stored
                        // percentages are available in memory before any delete takes place.
                        saveBill = saveBill.flatMap(saved ->
                                splitRepository.findByBillId(saved.id())
                                        .collectList()
                                        .flatMap(existingSplits -> {
                                            List<UUID> ids = existingSplits.stream()
                                                    .map(BillSplit::id)
                                                    .toList();
                                            Map<UUID, BigDecimal> pctMap = existingSplits.stream()
                                                    .collect(Collectors.toMap(
                                                            BillSplit::userId,
                                                            s -> s.percentage() != null ? s.percentage() : BigDecimal.ZERO));
                                            return computeSplitsFromBill(saved, pctMap)
                                                    .collectList()
                                                    .flatMap(newSplits ->
                                                            splitRepository.deleteAllById(ids)
                                                                    .thenMany(splitRepository.saveAll(newSplits))
                                                                    .then(Mono.just(saved))
                                                    );
                                        })
                        );
                    }

                    return saveBill.doOnSuccess(saved ->
                            eventBus.publish(householdId,
                                    new BillEvent("BILL_UPDATED", saved.id(), null, userId, OffsetDateTime.now())));
                });
    }

    public Mono<BillSplit> markSplitPaid(UUID splitId, UUID paidByUserId) {
        return splitRepository.findById(splitId)
                .flatMap(split -> billRepository.findById(split.billId())
                        .flatMap(bill -> requireMember(bill.householdId(), paidByUserId)
                                .flatMap(m -> {
                                    var updated = new BillSplit(split.id(), split.billId(), split.userId(),
                                            split.amountOwed(), OffsetDateTime.now(), paidByUserId, split.note(), split.percentage());
                                    return splitRepository.save(updated)
                                            .doOnSuccess(u -> eventBus.publish(bill.householdId(),
                                                    new BillEvent("SPLIT_PAID", bill.id(), u.id(), paidByUserId, OffsetDateTime.now())))
                                            .flatMap(u -> maybeReplicateBill(bill));
                                })));
    }

    public Mono<List<BillSplit>> markAllSplitsPaid(UUID billId, UUID paidByUserId) {
        return billRepository.findById(billId)
                .flatMap(bill -> requireMember(bill.householdId(), paidByUserId)
                        .flatMap(m -> splitRepository.findByBillId(billId)
                                .map(split -> new BillSplit(split.id(), split.billId(), split.userId(),
                                        split.amountOwed(), OffsetDateTime.now(), paidByUserId, split.note(), split.percentage()))
                                .collectList()
                                .flatMap(splits -> splitRepository.saveAll(splits).collectList())
                                .doOnSuccess(splits -> eventBus.publish(bill.householdId(),
                                        new BillEvent("SPLIT_MARKED_ALL_PAID", bill.id(), null, paidByUserId, OffsetDateTime.now())))
                                .flatMap(splits -> replicateBill(bill).thenReturn(splits))));
    }

    // B2: auto-replicate recurring bill when the last split is paid
    private Mono<BillSplit> maybeReplicateBill(Bill bill) {
        if ("ONCE".equals(bill.recurrence())) {
            return splitRepository.findById(bill.id()); // no-op path — just return something
        }
        return splitRepository.findByBillId(bill.id())
                .filter(s -> s.paidAt() == null)
                .count()
                .flatMap(unpaid -> {
                    if (unpaid == 0) return replicateBill(bill);
                    return Mono.empty();
                })
                .then(splitRepository.findByBillId(bill.id()).last());
    }

    private Mono<Bill> replicateBill(Bill original) {
        if ("ONCE".equals(original.recurrence())) return Mono.empty();

        var nextDueDate = "MONTHLY".equals(original.recurrence())
                ? original.dueDate().plusMonths(1)
                : original.dueDate().plusWeeks(1);

        var nextBill = new Bill(null, original.householdId(), original.title(), original.description(),
                nextDueDate, original.recurrence(), original.totalAmount(), original.splitMode(),
                original.createdBy(), null);

        return billRepository.save(nextBill)
                .flatMap(saved -> computeSplitsFromBill(saved, original.id())
                        .collectList()
                        .flatMapMany(splits -> splitRepository.saveAll(splits))
                        .then(Mono.just(saved)))
                .doOnSuccess(saved -> eventBus.publish(original.householdId(),
                        new BillEvent("BILL_CREATED", saved.id(), null, original.createdBy(), OffsetDateTime.now())));
    }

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

    // Compute splits using only the bill's own fields (used for create + update + replicate)
    private Flux<BillSplit> computeSplitsFromBill(Bill bill) {
        return computeSplitsFromBill(bill, bill.id());
    }

    // Compute splits using a pre-built percentage map (avoids a second DB read when the
    // existing splits have already been fetched and are available in memory).
    private Flux<BillSplit> computeSplitsFromBill(Bill bill, Map<UUID, BigDecimal> pctMap) {
        return memberRepository.findByHouseholdId(bill.householdId())
                .collectList()
                .flatMapMany(members -> switch (bill.splitMode()) {
                    case "EQUAL" -> {
                        BigDecimal each = bill.totalAmount().divide(BigDecimal.valueOf(members.size()), 2, RoundingMode.HALF_UP);
                        yield Flux.fromIterable(members)
                                .map(m -> new BillSplit(null, bill.id(), m.userId(), each, null, null, null, null));
                    }
                    case "PERCENTAGE" -> Flux.fromIterable(members)
                            .map(m -> {
                                BigDecimal pct = pctMap.getOrDefault(m.userId(), BigDecimal.ZERO);
                                BigDecimal amount = bill.totalAmount().multiply(pct)
                                        .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
                                return new BillSplit(null, bill.id(), m.userId(), amount, null, null, null, pct);
                            });
                    case "INCOME_RATIO" -> computeIncomeRatio(bill, members);
                    default -> Flux.error(new IllegalArgumentException("Cannot recompute splits for mode: " + bill.splitMode()));
                });
    }

    private Flux<BillSplit> computeSplitsFromBill(Bill bill, UUID sourceBillId) {
        return memberRepository.findByHouseholdId(bill.householdId())
                .collectList()
                .flatMapMany(members -> switch (bill.splitMode()) {
                    case "EQUAL" -> {
                        BigDecimal each = bill.totalAmount().divide(BigDecimal.valueOf(members.size()), 2, RoundingMode.HALF_UP);
                        yield Flux.fromIterable(members)
                                .map(m -> new BillSplit(null, bill.id(), m.userId(), each, null, null, null, null));
                    }
                    case "PERCENTAGE" -> splitRepository.findByBillId(sourceBillId)
                            .collectMap(BillSplit::userId, s -> s.percentage() != null ? s.percentage() : BigDecimal.ZERO)
                            .flatMapMany(pctMap -> Flux.fromIterable(members)
                                    .map(m -> {
                                        BigDecimal pct = pctMap.getOrDefault(m.userId(), BigDecimal.ZERO);
                                        BigDecimal amount = bill.totalAmount().multiply(pct)
                                                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
                                        return new BillSplit(null, bill.id(), m.userId(), amount, null, null, null, pct);
                                    }));
                    case "INCOME_RATIO" -> computeIncomeRatio(bill, members);
                    default -> Flux.error(new IllegalArgumentException("Cannot recompute splits for mode: " + bill.splitMode()));
                });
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
                .map(m -> new BillSplit(null, bill.id(), m.userId(), each, null, null, null, null));
    }

    private Flux<BillSplit> computePercentage(Bill bill, List<com.roomly.household.HouseholdMember> members, CreateBillRequest req) {
        return Flux.fromIterable(members)
                .map(m -> {
                    BigDecimal pct = req.percentages().getOrDefault(m.userId(), BigDecimal.ZERO);
                    BigDecimal amount = bill.totalAmount().multiply(pct).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
                    return new BillSplit(null, bill.id(), m.userId(), amount, null, null, null, pct);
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
                        return new BillSplit(null, bill.id(), u.id(), amount, null, null, null, null);
                    });
                });
    }

    private Mono<com.roomly.household.HouseholdMember> requireMember(UUID householdId, UUID userId) {
        return memberRepository.findByHouseholdIdAndUserId(householdId, userId)
                .switchIfEmpty(Mono.error(new AccessDeniedException("Not a member of this household")));
    }
}
