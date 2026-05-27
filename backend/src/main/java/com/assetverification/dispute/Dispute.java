package com.assetverification.dispute;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "disputes")
public class Dispute {

    public enum DisputeStatus {
        OPEN, RESOLVED, REJECTED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "verification_task_id", nullable = false)
    private Long verificationTaskId;
    @Column(name = "raised_by_id", nullable = false)
    private Long raisedById;
    @Column(nullable = false, length = 1000)
    private String reason;
    @Column(length = 2000)
    private String evidence;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DisputeStatus status = DisputeStatus.OPEN;
    @Column(length = 1000)
    private String resolution;
    @Column(name = "resolved_by_id")
    private Long resolvedById;
    @Column(name = "created_at")
    private LocalDateTime createdAt;
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public Dispute() {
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

    public Long getVerificationTaskId() {
        return verificationTaskId;
    }

    public void setVerificationTaskId(Long v) {
        this.verificationTaskId = v;
    }

    public Long getRaisedById() {
        return raisedById;
    }

    public void setRaisedById(Long v) {
        this.raisedById = v;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }

    public String getEvidence() {
        return evidence;
    }

    public void setEvidence(String evidence) {
        this.evidence = evidence;
    }

    public DisputeStatus getStatus() {
        return status;
    }

    public void setStatus(DisputeStatus status) {
        this.status = status;
    }

    public String getResolution() {
        return resolution;
    }

    public void setResolution(String resolution) {
        this.resolution = resolution;
    }

    public Long getResolvedById() {
        return resolvedById;
    }

    public void setResolvedById(Long v) {
        this.resolvedById = v;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public static DisputeBuilder builder() {
        return new DisputeBuilder();
    }

    public static class DisputeBuilder {
        private final Dispute d = new Dispute();

        public DisputeBuilder verificationTaskId(Long v) {
            d.verificationTaskId = v;
            return this;
        }

        public DisputeBuilder raisedById(Long v) {
            d.raisedById = v;
            return this;
        }

        public DisputeBuilder reason(String v) {
            d.reason = v;
            return this;
        }

        public DisputeBuilder evidence(String v) {
            d.evidence = v;
            return this;
        }

        public DisputeBuilder status(DisputeStatus v) {
            d.status = v;
            return this;
        }

        public Dispute build() {
            return d;
        }
    }
}
