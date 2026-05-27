package com.assetverification.cycle;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/cycles")
public class CycleController {

    private final CycleService cycleService;

    public CycleController(CycleService cycleService) {
        this.cycleService = cycleService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR','HOD','VERIFIER')")
    public ResponseEntity<List<VerificationCycle>> getAllCycles() {
        return ResponseEntity.ok(cycleService.getAllCycles());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR','VERIFIER','CUSTODIAN','HOD')")
    public ResponseEntity<VerificationCycle> getCycleById(@PathVariable Long id) {
        return ResponseEntity.ok(cycleService.getCycleById(id));
    }

    @GetMapping("/department/{department}")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR','HOD')")
    public ResponseEntity<List<VerificationCycle>> getByDepartment(@PathVariable String department) {
        return ResponseEntity.ok(cycleService.getCyclesByDepartment(department));
    }

    @PostMapping
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<VerificationCycle> createCycle(@RequestBody VerificationCycle cycle) {
        return ResponseEntity.ok(cycleService.createCycle(cycle));
    }

    @PutMapping("/{id}/assign-and-start")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<VerificationCycle> assignTasksAndStart(@PathVariable Long id,
            @RequestBody Map<String, Object> request) {
        @SuppressWarnings("unchecked")
        List<Integer> verifierIdsRaw = (List<Integer>) request.get("verifierIds");
        List<Long> verifierIds = verifierIdsRaw.stream().map(Integer::longValue).toList();
        return ResponseEntity.ok(cycleService.assignTasksAndStart(id, verifierIds));
    }

    @PutMapping("/{id}/start")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<VerificationCycle> startCycle(@PathVariable Long id) {
        return ResponseEntity.ok(cycleService.startCycle(id));
    }

    @PutMapping("/{id}/submit-to-hod")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<?> submitToHod(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(cycleService.submitToHod(id));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/check-hod/{department}")
    @PreAuthorize("hasAnyRole('COORDINATOR','ADMIN')")
    public ResponseEntity<?> checkHodForDepartment(@PathVariable String department) {
        boolean exists = cycleService.hasHodForDepartment(department);
        return ResponseEntity.ok(Map.of("exists", exists, "department", department));
    }

    @PutMapping("/{id}/verifier-submit")
    @PreAuthorize("hasRole('VERIFIER')")
    public ResponseEntity<?> submitByVerifier(@PathVariable Long id, @RequestBody Map<String, Object> payload) {
        try {
            String signature = (String) payload.get("signature");
            Long verifierId = Long.valueOf(payload.get("verifierId").toString());
            return ResponseEntity.ok(cycleService.submitByVerifier(id, verifierId, signature));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage() != null ? e.getMessage() : "Failed to submit signature"));
        }
    }

    @PutMapping("/{id}/complete")
    @PreAuthorize("hasRole('HOD')")
    public ResponseEntity<?> completeCycle(@PathVariable Long id, @RequestBody(required = false) Map<String, String> payload) {
        try {
            String signature = payload != null ? payload.get("signature") : null;
            return ResponseEntity.ok(cycleService.completeCycle(id, signature));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage() != null ? e.getMessage() : "Unknown error"));
        }
    }

    @PutMapping("/{id}/recheck")
    @PreAuthorize("hasRole('HOD')")
    public ResponseEntity<VerificationCycle> sendForRecheck(@PathVariable Long id) {
        return ResponseEntity.ok(cycleService.sendForRecheck(id));
    }

    @PutMapping("/{id}/finalize")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<VerificationCycle> finalizeCycle(@PathVariable Long id) {
        return ResponseEntity.ok(cycleService.finalizeCycle(id));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<?> deleteCycle(@PathVariable Long id) {
        cycleService.deleteCycle(id);
        return ResponseEntity.ok(Map.of("message", "Cycle deleted"));
    }
}
