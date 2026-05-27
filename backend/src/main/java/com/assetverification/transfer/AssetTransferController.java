package com.assetverification.transfer;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/transfers")
public class AssetTransferController {

    private final AssetTransferService transferService;

    public AssetTransferController(AssetTransferService transferService) {
        this.transferService = transferService;
    }

    /** Custodian creates a transfer request */
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','CUSTODIAN')")
    public ResponseEntity<?> createRequest(@RequestBody Map<String, Object> body) {
        Long fromCustodianId = Long.valueOf(body.get("fromCustodianId").toString());
        Long toCustodianId = Long.valueOf(body.get("toCustodianId").toString());
        List<Integer> rawIds = (List<Integer>) body.get("itemIds");
        List<Long> itemIds = rawIds.stream().map(Integer::longValue).toList();
        AssetTransferRequest req = transferService.createRequest(fromCustodianId, toCustodianId, itemIds);
        return ResponseEntity.ok(req);
    }

    /** Custodian gets their own requests (enriched) */
    @GetMapping("/custodian/{custodianId}")
    @PreAuthorize("hasAnyRole('ADMIN','CUSTODIAN')")
    public ResponseEntity<List<Map<String, Object>>> getRequestsByCustodian(@PathVariable Long custodianId) {
        return ResponseEntity.ok(transferService.getRequestsByCustodianEnriched(custodianId));
    }

    /** Admin gets all pending requests (enriched) */
    @GetMapping("/pending")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Map<String, Object>>> getPendingRequests() {
        return ResponseEntity.ok(transferService.getAllPendingRequestsEnriched());
    }

    /** Admin approves a request */
    @PutMapping("/{id}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> approveRequest(@PathVariable Long id, @RequestBody(required = false) Map<String, String> body) {
        String remarks = body != null ? body.getOrDefault("remarks", "") : "";
        return ResponseEntity.ok(transferService.approveRequest(id, remarks));
    }

    /** Admin declines a request */
    @PutMapping("/{id}/decline")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> declineRequest(@PathVariable Long id, @RequestBody(required = false) Map<String, String> body) {
        String remarks = body != null ? body.getOrDefault("remarks", "") : "";
        return ResponseEntity.ok(transferService.declineRequest(id, remarks));
    }
}
