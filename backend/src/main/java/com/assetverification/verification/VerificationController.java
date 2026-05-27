package com.assetverification.verification;

import com.assetverification.inventory.InventoryItem.ItemStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/verifications")
public class VerificationController {

    private final VerificationService verificationService;

    public VerificationController(VerificationService verificationService) {
        this.verificationService = verificationService;
    }

    @GetMapping("/my-tasks")
    @PreAuthorize("hasRole('VERIFIER')")
    public ResponseEntity<List<VerificationTask>> getMyTasks(@RequestParam Long verifierId) { return ResponseEntity.ok(verificationService.getTasksByVerifier(verifierId)); }

    @GetMapping("/my-tasks/pending")
    @PreAuthorize("hasRole('VERIFIER')")
    public ResponseEntity<List<VerificationTask>> getMyPendingTasks(@RequestParam Long verifierId) { return ResponseEntity.ok(verificationService.getPendingTasksByVerifier(verifierId)); }

    @GetMapping("/cycle/{cycleId}")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR','HOD')")
    public ResponseEntity<List<VerificationTask>> getTasksByCycle(@PathVariable Long cycleId) { return ResponseEntity.ok(verificationService.getTasksByCycle(cycleId)); }

    @GetMapping("/custodian/{custodianId}")
    @PreAuthorize("hasRole('CUSTODIAN')")
    public ResponseEntity<List<VerificationTask>> getTasksByCustodian(@PathVariable Long custodianId) {
        return ResponseEntity.ok(verificationService.getTasksByCustodian(custodianId));
    }

    @PostMapping("/bulk-accept")
    @PreAuthorize("hasRole('CUSTODIAN')")
    public ResponseEntity<Void> bulkAccept(@RequestBody List<Long> taskIds) {
        verificationService.bulkAcceptVerification(taskIds);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR','VERIFIER','CUSTODIAN','HOD')")
    public ResponseEntity<VerificationTask> getTaskById(@PathVariable Long id) { return ResponseEntity.ok(verificationService.getTaskById(id)); }

    @GetMapping("/item/{itemId}")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR','VERIFIER','CUSTODIAN','HOD')")
    public ResponseEntity<VerificationTask> getTaskByItemId(@PathVariable Long itemId) {
        VerificationTask task = verificationService.getTaskByItemId(itemId);
        if (task == null) return ResponseEntity.notFound().build();
        return ResponseEntity.ok(task);
    }

    @PutMapping("/{id}/submit")
    @PreAuthorize("hasRole('VERIFIER')")
    public ResponseEntity<VerificationTask> submitVerification(@PathVariable Long id, @RequestBody Map<String, String> request) {
        return ResponseEntity.ok(verificationService.submitVerification(id, ItemStatus.valueOf(request.get("status")), request.get("remarks"), request.get("comments")));
    }

    @PutMapping("/bulk-submit")
    @PreAuthorize("hasRole('VERIFIER')")
    public ResponseEntity<?> bulkSubmitVerification(@RequestBody Map<String, List<Number>> request) {
        List<Number> rawIds = request.get("taskIds");
        List<Long> taskIds = rawIds.stream().map(Number::longValue).toList();
        verificationService.bulkSubmitVerification(taskIds, ItemStatus.AVAILABLE, "Good condition", "");
        return ResponseEntity.ok(Map.of("message", "Bulk verification successful"));
    }

    @PostMapping("/{id}/upload-image")
    @PreAuthorize("hasRole('VERIFIER')")
    public ResponseEntity<?> uploadImage(@PathVariable Long id, @RequestParam("file") MultipartFile file) {
        try { VerificationTask task = verificationService.uploadImage(id, file); return ResponseEntity.ok(Map.of("message", "Image uploaded successfully", "imageKeys", task.getImageKeys())); }
        catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }
    }

    @GetMapping("/{id}/images")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR','VERIFIER','CUSTODIAN','HOD')")
    public ResponseEntity<?> getImages(@PathVariable Long id) { return ResponseEntity.ok(Map.of("images", verificationService.getImageUrls(id))); }

    @PutMapping("/{id}/accept")
    @PreAuthorize("hasRole('CUSTODIAN')")
    public ResponseEntity<VerificationTask> acceptVerification(@PathVariable Long id) { return ResponseEntity.ok(verificationService.acceptVerification(id)); }

    @PutMapping("/{id}/reject")
    @PreAuthorize("hasRole('CUSTODIAN')")
    public ResponseEntity<VerificationTask> rejectVerification(@PathVariable Long id) { return ResponseEntity.ok(verificationService.rejectVerification(id)); }

    @GetMapping("/cycle/{cycleId}/completion")
    @PreAuthorize("hasAnyRole('COORDINATOR','HOD')")
    public ResponseEntity<?> getCompletion(@PathVariable Long cycleId) { return ResponseEntity.ok(Map.of("completionPercentage", verificationService.getCompletionPercentage(cycleId))); }
}
