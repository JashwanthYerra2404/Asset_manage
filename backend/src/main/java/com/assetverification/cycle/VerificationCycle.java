package com.assetverification.cycle;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "verification_cycles")
public class VerificationCycle {

    public enum CycleStatus {
        DRAFT, IN_PROGRESS, PENDING_HOD, PENDING_ADMIN, COMPLETE
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false)
    private String name;
    @Column(name = "financial_year", nullable = false)
    private String financialYear;
    private String department;
    @Column(name = "start_date")
    private LocalDate startDate;
    @Column(name = "end_date")
    private LocalDate endDate;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private CycleStatus status = CycleStatus.DRAFT;
    @Column(name = "created_by")
    private Long createdBy;
    @Column(name = "total_items")
    private Integer totalItems = 0;
    @Column(name = "verified_items")
    private Integer verifiedItems = 0;
    @Column(name = "created_at")
    private LocalDateTime createdAt;
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "verifier_signature_url")
    private String verifierSignatureUrl;
    @Column(name = "hod_signature_url")
    private String hodSignatureUrl;
    @Column(name = "signed_verifiers", length = 1000)
    private String signedVerifiers = ""; // Comma-separated list of user IDs who signed
    @Column(name = "verifier_sig_urls", length = 3000)
    private String verifierSignatureUrls = ""; // Comma-separated list of signature URLs

    public VerificationCycle() {
    }

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getFinancialYear() {
        return financialYear;
    }

    public void setFinancialYear(String financialYear) {
        this.financialYear = financialYear;
    }

    public String getDepartment() {
        return department;
    }

    public void setDepartment(String department) {
        this.department = department;
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public void setStartDate(LocalDate startDate) {
        this.startDate = startDate;
    }

    public LocalDate getEndDate() {
        return endDate;
    }

    public void setEndDate(LocalDate endDate) {
        this.endDate = endDate;
    }

    public CycleStatus getStatus() {
        return status;
    }

    public void setStatus(CycleStatus status) {
        this.status = status;
    }

    public Long getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(Long createdBy) {
        this.createdBy = createdBy;
    }

    public Integer getTotalItems() {
        return totalItems;
    }

    public void setTotalItems(Integer totalItems) {
        this.totalItems = totalItems;
    }

    public Integer getVerifiedItems() {
        return verifiedItems;
    }

    public void setVerifiedItems(Integer verifiedItems) {
        this.verifiedItems = verifiedItems;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public String getVerifierSignatureUrl() {
        return verifierSignatureUrl;
    }

    public void setVerifierSignatureUrl(String verifierSignatureUrl) {
        this.verifierSignatureUrl = verifierSignatureUrl;
    }

    public String getHodSignatureUrl() {
        return hodSignatureUrl;
    }

    public void setHodSignatureUrl(String hodSignatureUrl) {
        this.hodSignatureUrl = hodSignatureUrl;
    }

    public String getSignedVerifiers() {
        return signedVerifiers;
    }

    public void setSignedVerifiers(String signedVerifiers) {
        this.signedVerifiers = signedVerifiers;
    }

    public String getVerifierSignatureUrls() {
        return verifierSignatureUrls;
    }

    public void setVerifierSignatureUrls(String verifierSignatureUrls) {
        this.verifierSignatureUrls = verifierSignatureUrls;
    }
}
