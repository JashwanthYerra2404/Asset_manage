package com.assetverification.certificate;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface CertificateRequestRepository extends JpaRepository<CertificateRequest, Long> {
    List<CertificateRequest> findByCustodianId(Long custodianId);
    List<CertificateRequest> findByAdminId(Long adminId);
}
