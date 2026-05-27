package com.assetverification.verification;

import com.assetverification.inventory.InventoryItem.ItemStatus;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "verification_tasks")
public class VerificationTask {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "cycle_id", nullable = false)
    private Long cycleId;
    @Column(name = "inventory_item_id", nullable = false)
    private Long inventoryItemId;
    @Column(name = "verifier_id")
    private Long verifierId;
    @Enumerated(EnumType.STRING)
    private ItemStatus status;
    private String remarks;
    private String comments;
    @Column(name = "image_keys", length = 2000)
    private String imageKeys;
    @Column(name = "custodian_accepted")
    private Boolean custodianAccepted;
    @Column(name = "verified_at")
    private LocalDateTime verifiedAt;
    private boolean submitted = false;
    @Column(name = "created_at")
    private LocalDateTime createdAt;
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public VerificationTask() {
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

    public Long getCycleId() {
        return cycleId;
    }

    public void setCycleId(Long cycleId) {
        this.cycleId = cycleId;
    }

    public Long getInventoryItemId() {
        return inventoryItemId;
    }

    public void setInventoryItemId(Long inventoryItemId) {
        this.inventoryItemId = inventoryItemId;
    }

    public Long getVerifierId() {
        return verifierId;
    }

    public void setVerifierId(Long verifierId) {
        this.verifierId = verifierId;
    }

    public ItemStatus getStatus() {
        return status;
    }

    public void setStatus(ItemStatus status) {
        this.status = status;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }

    public String getComments() {
        return comments;
    }

    public void setComments(String comments) {
        this.comments = comments;
    }

    public String getImageKeys() {
        return imageKeys;
    }

    public void setImageKeys(String imageKeys) {
        this.imageKeys = imageKeys;
    }

    public Boolean getCustodianAccepted() {
        return custodianAccepted;
    }

    public void setCustodianAccepted(Boolean custodianAccepted) {
        this.custodianAccepted = custodianAccepted;
    }

    public LocalDateTime getVerifiedAt() {
        return verifiedAt;
    }

    public void setVerifiedAt(LocalDateTime verifiedAt) {
        this.verifiedAt = verifiedAt;
    }

    public boolean isSubmitted() {
        return submitted;
    }

    public void setSubmitted(boolean submitted) {
        this.submitted = submitted;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public static VerificationTaskBuilder builder() {
        return new VerificationTaskBuilder();
    }

    public static class VerificationTaskBuilder {
        private final VerificationTask t = new VerificationTask();

        public VerificationTaskBuilder cycleId(Long v) {
            t.cycleId = v;
            return this;
        }

        public VerificationTaskBuilder inventoryItemId(Long v) {
            t.inventoryItemId = v;
            return this;
        }

        public VerificationTaskBuilder verifierId(Long v) {
            t.verifierId = v;
            return this;
        }

        public VerificationTaskBuilder submitted(boolean v) {
            t.submitted = v;
            return this;
        }

        public VerificationTask build() {
            return t;
        }
    }
}
