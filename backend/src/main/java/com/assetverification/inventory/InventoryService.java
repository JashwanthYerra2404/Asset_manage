package com.assetverification.inventory;

import com.assetverification.inventory.InventoryItem.ItemStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;

@Service
public class InventoryService {

    private final InventoryRepository inventoryRepository;
    private final ExcelImportService excelImportService;

    public InventoryService(InventoryRepository inventoryRepository, ExcelImportService excelImportService) {
        this.inventoryRepository = inventoryRepository;
        this.excelImportService = excelImportService;
    }

    public List<InventoryItem> getAllItems() {
        return inventoryRepository.findAll();
    }

    public InventoryItem getItemById(Long id) {
        return inventoryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Inventory item not found with id: " + id));
    }

    public List<InventoryItem> getItemsByDepartment(String department) {
        return inventoryRepository.findByDepartment(department);
    }

    public List<InventoryItem> getItemsByStatus(ItemStatus status) {
        return inventoryRepository.findByStatus(status);
    }

    public List<InventoryItem> getItemsByCustodian(Long custodianId) {
        return inventoryRepository.findByCustodianId(custodianId);
    }

    public InventoryItem createItem(InventoryItem item) {
        if (item.getStatus() == null)
            item.setStatus(ItemStatus.NOT_VERIFIED);
        return inventoryRepository.save(item);
    }

    public InventoryItem updateItem(Long id, InventoryItem updates) {
        InventoryItem item = getItemById(id);
        if (updates.getAssetName() != null)
            item.setAssetName(updates.getAssetName());
        if (updates.getAssetTagNumber() != null)
            item.setAssetTagNumber(updates.getAssetTagNumber());
        if (updates.getAssetCategory() != null)
            item.setAssetCategory(updates.getAssetCategory());
        if (updates.getFinancialYear() != null)
            item.setFinancialYear(updates.getFinancialYear());
        if (updates.getSupplierName() != null)
            item.setSupplierName(updates.getSupplierName());
        if (updates.getPoNumber() != null)
            item.setPoNumber(updates.getPoNumber());
        if (updates.getPoDate() != null)
            item.setPoDate(updates.getPoDate());
        if (updates.getInvoiceNumber() != null)
            item.setInvoiceNumber(updates.getInvoiceNumber());
        if (updates.getInvoiceDate() != null)
            item.setInvoiceDate(updates.getInvoiceDate());
        if (updates.getAssetValue() != null)
            item.setAssetValue(updates.getAssetValue());
        if (updates.getDepartment() != null)
            item.setDepartment(updates.getDepartment());
        if (updates.getAssetLocation() != null)
            item.setAssetLocation(updates.getAssetLocation());
        if (updates.getStatus() != null)
            item.setStatus(updates.getStatus());
        if (updates.getVerificationRemarks() != null)
            item.setVerificationRemarks(updates.getVerificationRemarks());
        if (updates.getComments() != null)
            item.setComments(updates.getComments());
        return inventoryRepository.save(item);
    }

    public InventoryItem updateLocation(Long id, String newLocation) {
        InventoryItem item = getItemById(id);
        item.setAssetLocation(newLocation);
        return inventoryRepository.save(item);
    }

    public InventoryItem assignCustodian(Long itemId, Long custodianId, String department) {
        InventoryItem item = getItemById(itemId);
        item.setCustodianId(custodianId);
        if (department != null)
            item.setDepartment(department);
        return inventoryRepository.save(item);
    }

    public List<InventoryItem> bulkImport(MultipartFile file) throws Exception {
        return excelImportService.importFromExcel(file);
    }

    public void deleteItem(Long id) {
        inventoryRepository.deleteById(id);
    }

    public long countByDepartment(String department) {
        return inventoryRepository.countByDepartment(department);
    }

    public long countByDepartmentAndStatus(String department, ItemStatus status) {
        return inventoryRepository.countByDepartmentAndStatus(department, status);
    }

    public void transferAssets(List<Long> itemIds, Long newCustodianId) {
        for (Long itemId : itemIds) {
            InventoryItem item = getItemById(itemId);
            item.setCustodianId(newCustodianId);
            inventoryRepository.save(item);
        }
    }

    public List<String> getActiveDepartments() {
        return inventoryRepository.findDistinctActiveDepartments();
    }
}
