package com.assetverification.inventory;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "inventory_items")
public class InventoryItem {

    public enum ItemStatus {
        NOT_VERIFIED, AVAILABLE, COULDNT_LOCATE, OBSOLETE_UNSERVICEABLE, RELOCATED,
        Verified, UnVerified
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "asset_tag_number", nullable = false)
    private String assetTagNumber;

    @Column(name = "asset_name", nullable = false)
    private String assetName;

    @Column(name = "asset_category")
    private String assetCategory;

    @Column(name = "financial_year")
    private String financialYear;

    @Column(name = "supplier_name")
    private String supplierName;

    @Column(name = "po_number")
    private String poNumber;

    @Column(name = "po_date")
    private String poDate;

    @Column(name = "invoice_number")
    private String invoiceNumber;

    @Column(name = "invoice_date")
    private String invoiceDate;

    @Column(name = "asset_value")
    private Double assetValue;

    private String department;

    @Column(name = "asset_location")
    private String assetLocation;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ItemStatus status = ItemStatus.NOT_VERIFIED;

    @Column(name = "verification_remarks")
    private String verificationRemarks;

    private String comments;

    @Column(name = "custodian_id")
    private Long custodianId;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // --- Keep legacy columns so Hibernate doesn't crash on existing data ---
    @Column(name = "serial_number")
    private Integer serialNumber;
    @Column(name = "total_qty")
    private Integer totalQty;
    @Column(name = "funds_from")
    private String fundsFrom;
    @Column(name = "indentor_name")
    private String indentorName;
    @Column(name = "warranty_details")
    private String warrantyDetails;
    @Column(name = "present_location")
    private String presentLocation;

    public InventoryItem() {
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

    // ── Getters & Setters ──

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getAssetTagNumber() { return assetTagNumber; }
    public void setAssetTagNumber(String assetTagNumber) { this.assetTagNumber = assetTagNumber; }

    public String getAssetName() { return assetName; }
    public void setAssetName(String assetName) { this.assetName = assetName; }

    public String getAssetCategory() { return assetCategory; }
    public void setAssetCategory(String assetCategory) { this.assetCategory = assetCategory; }

    public String getFinancialYear() { return financialYear; }
    public void setFinancialYear(String financialYear) { this.financialYear = financialYear; }

    public String getSupplierName() { return supplierName; }
    public void setSupplierName(String supplierName) { this.supplierName = supplierName; }

    public String getPoNumber() { return poNumber; }
    public void setPoNumber(String poNumber) { this.poNumber = poNumber; }

    public String getPoDate() { return poDate; }
    public void setPoDate(String poDate) { this.poDate = poDate; }

    public String getInvoiceNumber() { return invoiceNumber; }
    public void setInvoiceNumber(String invoiceNumber) { this.invoiceNumber = invoiceNumber; }

    public String getInvoiceDate() { return invoiceDate; }
    public void setInvoiceDate(String invoiceDate) { this.invoiceDate = invoiceDate; }

    public Double getAssetValue() { return assetValue; }
    public void setAssetValue(Double assetValue) { this.assetValue = assetValue; }

    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }

    public String getAssetLocation() { return assetLocation; }
    public void setAssetLocation(String assetLocation) { this.assetLocation = assetLocation; }

    public ItemStatus getStatus() { return status; }
    public void setStatus(ItemStatus status) { this.status = status; }

    public String getVerificationRemarks() { return verificationRemarks; }
    public void setVerificationRemarks(String verificationRemarks) { this.verificationRemarks = verificationRemarks; }

    public String getComments() { return comments; }
    public void setComments(String comments) { this.comments = comments; }

    public Long getCustodianId() { return custodianId; }
    public void setCustodianId(Long custodianId) { this.custodianId = custodianId; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }

    // Legacy getters (kept for backward compatibility with PDF service etc.)
    public Integer getSerialNumber() { return serialNumber; }
    public void setSerialNumber(Integer serialNumber) { this.serialNumber = serialNumber; }
    public Integer getTotalQty() { return totalQty; }
    public void setTotalQty(Integer totalQty) { this.totalQty = totalQty; }
    public String getFundsFrom() { return fundsFrom; }
    public void setFundsFrom(String fundsFrom) { this.fundsFrom = fundsFrom; }
    public String getIndentorName() { return indentorName; }
    public void setIndentorName(String indentorName) { this.indentorName = indentorName; }
    public String getWarrantyDetails() { return warrantyDetails; }
    public void setWarrantyDetails(String warrantyDetails) { this.warrantyDetails = warrantyDetails; }
    public String getPresentLocation() { return presentLocation; }
    public void setPresentLocation(String presentLocation) { this.presentLocation = presentLocation; }

    // ── Builder ──

    public static InventoryItemBuilder builder() {
        return new InventoryItemBuilder();
    }

    public static class InventoryItemBuilder {
        private final InventoryItem i = new InventoryItem();

        public InventoryItemBuilder assetTagNumber(String v) { i.assetTagNumber = v; return this; }
        public InventoryItemBuilder assetName(String v) { i.assetName = v; return this; }
        public InventoryItemBuilder assetCategory(String v) { i.assetCategory = v; return this; }
        public InventoryItemBuilder financialYear(String v) { i.financialYear = v; return this; }
        public InventoryItemBuilder supplierName(String v) { i.supplierName = v; return this; }
        public InventoryItemBuilder poNumber(String v) { i.poNumber = v; return this; }
        public InventoryItemBuilder poDate(String v) { i.poDate = v; return this; }
        public InventoryItemBuilder invoiceNumber(String v) { i.invoiceNumber = v; return this; }
        public InventoryItemBuilder invoiceDate(String v) { i.invoiceDate = v; return this; }
        public InventoryItemBuilder assetValue(Double v) { i.assetValue = v; return this; }
        public InventoryItemBuilder department(String v) { i.department = v; return this; }
        public InventoryItemBuilder assetLocation(String v) { i.assetLocation = v; return this; }
        public InventoryItemBuilder status(ItemStatus v) { i.status = v; return this; }
        public InventoryItemBuilder verificationRemarks(String v) { i.verificationRemarks = v; return this; }
        public InventoryItemBuilder comments(String v) { i.comments = v; return this; }
        public InventoryItemBuilder custodianId(Long v) { i.custodianId = v; return this; }

        // Legacy builder methods
        public InventoryItemBuilder serialNumber(Integer v) { i.serialNumber = v; return this; }
        public InventoryItemBuilder totalQty(Integer v) { i.totalQty = v; return this; }
        public InventoryItemBuilder fundsFrom(String v) { i.fundsFrom = v; return this; }
        public InventoryItemBuilder indentorName(String v) { i.indentorName = v; return this; }
        public InventoryItemBuilder warrantyDetails(String v) { i.warrantyDetails = v; return this; }
        public InventoryItemBuilder presentLocation(String v) { i.presentLocation = v; return this; }

        public InventoryItem build() { return i; }
    }
}
