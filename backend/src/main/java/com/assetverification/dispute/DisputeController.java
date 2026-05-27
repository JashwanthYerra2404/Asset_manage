package com.assetverification.dispute;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/disputes")
public class DisputeController {

    private final DisputeService disputeService;

    public DisputeController(DisputeService disputeService) {
        this.disputeService = disputeService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public ResponseEntity<List<Dispute>> getAllDisputes() {
        return ResponseEntity.ok(disputeService.getAllDisputes());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR','CUSTODIAN')")
    public ResponseEntity<Dispute> getDisputeById(@PathVariable Long id) {
        return ResponseEntity.ok(disputeService.getDisputeById(id));
    }

    @GetMapping("/task/{taskId}")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR','VERIFIER','CUSTODIAN','HOD')")
    public ResponseEntity<List<Dispute>> getByTask(@PathVariable Long taskId) {
        return ResponseEntity.ok(disputeService.getDisputesByTask(taskId));
    }

    @GetMapping("/cycle/{cycleId}")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR','HOD')")
    public ResponseEntity<List<Dispute>> getByCycle(@PathVariable Long cycleId) {
        return ResponseEntity.ok(disputeService.getDisputesByCycle(cycleId));
    }

    @GetMapping("/open")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public ResponseEntity<List<Dispute>> getOpenDisputes() {
        return ResponseEntity.ok(disputeService.getOpenDisputes());
    }

    @PostMapping
    @PreAuthorize("hasRole('CUSTODIAN')")
    public ResponseEntity<Dispute> raiseDispute(@RequestBody Map<String, Object> request) {
        return ResponseEntity.ok(disputeService.raiseDispute(
                Long.valueOf(request.get("verificationTaskId").toString()),
                Long.valueOf(request.get("raisedById").toString()),
                (String) request.get("reason"), (String) request.get("evidence")));
    }

    @PutMapping("/{id}/resolve")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<Dispute> resolveDispute(@PathVariable Long id, @RequestBody Map<String, Object> req) {
        return ResponseEntity.ok(disputeService.resolveDispute(id, (String) req.get("resolution"),
                Long.valueOf(req.get("resolvedById").toString())));
    }

    @PutMapping("/{id}/reject")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<Dispute> rejectDispute(@PathVariable Long id, @RequestBody Map<String, Object> req) {
        return ResponseEntity.ok(disputeService.rejectDispute(id, (String) req.get("resolution"),
                Long.valueOf(req.get("resolvedById").toString())));
    }
}
