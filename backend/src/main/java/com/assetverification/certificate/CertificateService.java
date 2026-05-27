package com.assetverification.certificate;

import com.assetverification.notification.NotificationProducer;
import com.assetverification.notification.NotificationType;
import com.assetverification.report.PdfReportService;
import com.assetverification.user.User;
import com.assetverification.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class CertificateService {

    private static final Logger log = LoggerFactory.getLogger(CertificateService.class);

    private final CertificateRequestRepository repository;
    private final PdfReportService pdfReportService;
    private final UserRepository userRepository;
    private final NotificationProducer notificationProducer;

    public CertificateService(CertificateRequestRepository repository, PdfReportService pdfReportService,
                               UserRepository userRepository, NotificationProducer notificationProducer) {
        this.repository = repository;
        this.pdfReportService = pdfReportService;
        this.userRepository = userRepository;
        this.notificationProducer = notificationProducer;
    }

    public CertificateRequest createRequest(Long custodianId, Long adminId) {
        CertificateRequest request = new CertificateRequest();
        request.setCustodianId(custodianId);
        request.setAdminId(adminId);
        request.setStatus(CertificateRequest.Status.PENDING);
        CertificateRequest saved = repository.save(request);

        // --- TRIGGER 7: Notify the custodian about the certificate request ---
        try {
            User custodian = userRepository.findById(custodianId).orElse(null);
            String adminName = userRepository.findById(adminId)
                    .map(u -> u.getFullName() != null ? u.getFullName() : u.getUsername())
                    .orElse("Admin");

            if (custodian != null) {
                Map<String, String> data = new HashMap<>();
                data.put("adminName", adminName);
                data.put("requestDate", LocalDate.now().toString());
                notificationProducer.send(
                        NotificationType.CERTIFICATE_REQUESTED,
                        custodian.getEmail(),
                        custodian.getFullName() != null ? custodian.getFullName() : custodian.getUsername(),
                        "Inventory Certificate Requested",
                        data
                );
            }
        } catch (Exception e) {
            log.error("Failed to send certificate-requested notification for custodian {}: {}", custodianId, e.getMessage(), e);
        }

        return saved;
    }

    public List<CertificateRequest> getRequestsForCustodian(Long custodianId) {
        return repository.findByCustodianId(custodianId);
    }

    public List<CertificateRequest> getAllRequests() {
        return repository.findAll();
    }

    public CertificateRequest signCertificate(Long id, String signatureUrl) {
        CertificateRequest request = repository.findById(id).orElseThrow(() -> new RuntimeException("Request not found"));
        request.setSignatureUrl(signatureUrl);
        request.setStatus(CertificateRequest.Status.SIGNED);
        return repository.save(request);
    }

    public CertificateRequest submitCertificate(Long id) {
        CertificateRequest request = repository.findById(id).orElseThrow(() -> new RuntimeException("Request not found"));
        request.setStatus(CertificateRequest.Status.SUBMITTED);
        return repository.save(request);
    }

    public byte[] generateCertificatePdf(Long requestId) throws Exception {
        CertificateRequest request = repository.findById(requestId).orElseThrow(() -> new RuntimeException("Request not found"));
        return pdfReportService.generateInventoryCertificate(request.getCustodianId(), request.getSignatureUrl(), request.getCreatedAt());
    }
}
