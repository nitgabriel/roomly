package com.roomly.bill;

import com.roomly.bill.dto.AddNoteRequest;
import com.roomly.bill.dto.CreateBillRequest;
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
    public Flux<Bill> list(@PathVariable UUID householdId) {
        return billService.listBills(householdId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<Bill> create(@PathVariable UUID householdId,
                              @RequestBody CreateBillRequest req,
                              Authentication auth) {
        return billService.createBill(householdId, UUID.fromString(auth.getName()), req);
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
    public Mono<BillNote> addNote(@PathVariable UUID billId,
                                   @RequestBody AddNoteRequest req,
                                   Authentication auth) {
        return billService.addNote(billId, UUID.fromString(auth.getName()), req.content());
    }

    @GetMapping("/{billId}/notes")
    public Flux<BillNote> getNotes(@PathVariable UUID billId) {
        return billService.getNotes(billId);
    }
}
