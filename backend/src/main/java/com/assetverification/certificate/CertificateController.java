package com.assetverification.certificate;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/certificates")
public class CertificateController {

    private final CertificateService certificateService;

    public CertificateController(CertificateService certificateService) {
        this.certificateService = certificateService;
    }

    @PostMapping("/request")
    public ResponseEntity<CertificateRequest> requestCertificate(@RequestBody Map<String, Long> payload) {
        Long custodianId = payload.get("custodianId");
        Long adminId = payload.get("adminId");
        return ResponseEntity.ok(certificateService.createRequest(custodianId, adminId));
    }

    @GetMapping("/custodian/{custodianId}")
    public ResponseEntity<List<CertificateRequest>> getRequestsForCustodian(@PathVariable Long custodianId) {
        return ResponseEntity.ok(certificateService.getRequestsForCustodian(custodianId));
    }

    @GetMapping("/all")
    public ResponseEntity<List<CertificateRequest>> getAllRequests() {
        return ResponseEntity.ok(certificateService.getAllRequests());
    }

    @PostMapping("/{id}/sign")
    public ResponseEntity<CertificateRequest> signCertificate(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        return ResponseEntity.ok(certificateService.signCertificate(id, payload.get("signatureUrl")));
    }

    @PostMapping("/{id}/submit")
    public ResponseEntity<CertificateRequest> submitCertificate(@PathVariable Long id) {
        return ResponseEntity.ok(certificateService.submitCertificate(id));
    }

    @GetMapping("/{id}/preview")
    public ResponseEntity<byte[]> previewCertificate(@PathVariable Long id) {
        try {
            byte[] pdfBytes = certificateService.generateCertificatePdf(id);
            return ResponseEntity.ok()
                    .header("Content-Type", "application/pdf")
                    .body(pdfBytes);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().build();
        }
    }
}
