package com.roomly.bill;

import com.roomly.bill.dto.AddNoteRequest;
import com.roomly.bill.dto.CreateBillRequest;
import com.roomly.bill.dto.UpdateBillRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/households/{householdId}/bills")
public class BillController {

    private final BillService billService;

    public BillController(BillService billService) {
        this.billService = billService;
    }

    @GetMapping
    public Flux<Bill> list(@PathVariable UUID householdId, Authentication auth) {
        return billService.listBills(householdId, UUID.fromString(auth.getName()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<Bill> create(@PathVariable UUID householdId,
                              @Valid @RequestBody CreateBillRequest req,
                              Authentication auth) {
        return billService.createBill(householdId, UUID.fromString(auth.getName()), req);
    }

    // B1: get splits for a specific bill
    @GetMapping("/{billId}/splits")
    public Flux<BillSplit> getSplits(@PathVariable UUID householdId,
                                      @PathVariable UUID billId,
                                      Authentication auth) {
        return billService.getSplits(billId, householdId, UUID.fromString(auth.getName()));
    }

    // B3: partial update of bill fields
    @PatchMapping("/{billId}")
    public Mono<Bill> update(@PathVariable UUID householdId,
                              @PathVariable UUID billId,
                              @Valid @RequestBody UpdateBillRequest req,
                              Authentication auth) {
        return billService.updateBill(billId, householdId, UUID.fromString(auth.getName()), req);
    }

    @PatchMapping("/{billId}/splits/{splitId}/pay")
    public Mono<BillSplit> markPaid(@PathVariable UUID splitId, Authentication auth) {
        return billService.markSplitPaid(splitId, UUID.fromString(auth.getName()));
    }

    @PatchMapping("/{billId}/splits/pay-all")
    public Mono<List<BillSplit>> markAllPaid(@PathVariable UUID billId, Authentication auth) {
        return billService.markAllSplitsPaid(billId, UUID.fromString(auth.getName()));
    }

    @PostMapping("/{billId}/notes")
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<BillNote> addNote(@PathVariable UUID householdId,
                                   @PathVariable UUID billId,
                                   @Valid @RequestBody AddNoteRequest req,
                                   Authentication auth) {
        return billService.addNote(billId, householdId, UUID.fromString(auth.getName()), req.content());
    }

    @GetMapping("/{billId}/notes")
    public Flux<BillNote> getNotes(@PathVariable UUID householdId,
                                    @PathVariable UUID billId,
                                    Authentication auth) {
        return billService.getNotes(billId, householdId, UUID.fromString(auth.getName()));
    }
}
