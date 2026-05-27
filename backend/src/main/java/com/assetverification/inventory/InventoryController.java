package com.assetverification.inventory;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/inventory")
public class InventoryController {

    private final InventoryService inventoryService;

    public InventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR','HOD','VERIFIER')")
    public ResponseEntity<List<InventoryItem>> getAllItems() {
        return ResponseEntity.ok(inventoryService.getAllItems());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR','VERIFIER','CUSTODIAN','HOD')")
    public ResponseEntity<InventoryItem> getItemById(@PathVariable Long id) {
        return ResponseEntity.ok(inventoryService.getItemById(id));
    }

    @GetMapping("/department/{department}")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR','HOD')")
    public ResponseEntity<List<InventoryItem>> getByDepartment(@PathVariable String department) {
        return ResponseEntity.ok(inventoryService.getItemsByDepartment(department));
    }

    @GetMapping("/custodian/{custodianId}")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR','CUSTODIAN')")
    public ResponseEntity<List<InventoryItem>> getByCustodian(@PathVariable Long custodianId) {
        return ResponseEntity.ok(inventoryService.getItemsByCustodian(custodianId));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<InventoryItem> createItem(@RequestBody InventoryItem item) {
        return ResponseEntity.ok(inventoryService.createItem(item));
    }

    @PostMapping("/upload")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> bulkUpload(@RequestParam("file") MultipartFile file) {
        try {
            List<InventoryItem> items = inventoryService.bulkImport(file);
            return ResponseEntity
                    .ok(Map.of("message", "Successfully imported " + items.size() + " items", "count", items.size()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<InventoryItem> updateItem(@PathVariable Long id, @RequestBody InventoryItem item) {
        return ResponseEntity.ok(inventoryService.updateItem(id, item));
    }

    @PutMapping("/{id}/location")
    @PreAuthorize("hasAnyRole('ADMIN','CUSTODIAN')")
    public ResponseEntity<InventoryItem> updateLocation(@PathVariable Long id, @RequestBody Map<String, String> request) {
        return ResponseEntity.ok(inventoryService.updateLocation(id, request.get("location")));
    }

    @PutMapping("/{id}/assign")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<InventoryItem> assignCustodian(@PathVariable Long id,
            @RequestBody Map<String, Object> request) {
        return ResponseEntity.ok(inventoryService.assignCustodian(id,
                Long.valueOf(request.get("custodianId").toString()), (String) request.get("department")));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> deleteItem(@PathVariable Long id) {
        inventoryService.deleteItem(id);
        return ResponseEntity.ok(Map.of("message", "Item deleted"));
    }

    @GetMapping("/active-departments")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR','HOD','VERIFIER','CUSTODIAN')")
    public ResponseEntity<List<String>> getActiveDepartments() {
        return ResponseEntity.ok(inventoryService.getActiveDepartments());
    }

    @PostMapping("/transfer")
    @PreAuthorize("hasAnyRole('ADMIN','CUSTODIAN')")
    public ResponseEntity<?> transferAssets(@RequestBody Map<String, Object> request) {
        List<Integer> itemIdsRaw = (List<Integer>) request.get("itemIds");
        List<Long> itemIds = itemIdsRaw.stream().map(Integer::longValue).toList();
        Long newCustodianId = Long.valueOf(request.get("newCustodianId").toString());
        inventoryService.transferAssets(itemIds, newCustodianId);
        return ResponseEntity.ok(Map.of("message", "Assets transferred successfully"));
    }
}
