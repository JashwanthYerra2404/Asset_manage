package com.assetverification.transfer;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "asset_transfer_requests")
public class AssetTransferRequest {

    public enum TransferStatus {
        PENDING, APPROVED, DECLINED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "from_custodian_id", nullable = false)
    private Long fromCustodianId;

    @Column(name = "to_custodian_id", nullable = false)
    private Long toCustodianId;

    @ElementCollection
    @CollectionTable(name = "transfer_request_items", joinColumns = @JoinColumn(name = "request_id"))
    @Column(name = "item_id")
    private List<Long> itemIds;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TransferStatus status = TransferStatus.PENDING;

    @Column(name = "admin_remarks")
    private String adminRemarks;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public Long getFromCustodianId() { return fromCustodianId; }
    public void setFromCustodianId(Long fromCustodianId) { this.fromCustodianId = fromCustodianId; }
    public Long getToCustodianId() { return toCustodianId; }
    public void setToCustodianId(Long toCustodianId) { this.toCustodianId = toCustodianId; }
    public List<Long> getItemIds() { return itemIds; }
    public void setItemIds(List<Long> itemIds) { this.itemIds = itemIds; }
    public TransferStatus getStatus() { return status; }
    public void setStatus(TransferStatus status) { this.status = status; }
    public String getAdminRemarks() { return adminRemarks; }
    public void setAdminRemarks(String adminRemarks) { this.adminRemarks = adminRemarks; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
