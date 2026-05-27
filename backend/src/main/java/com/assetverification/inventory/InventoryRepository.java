package com.assetverification.inventory;

import com.assetverification.inventory.InventoryItem.ItemStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface InventoryRepository extends JpaRepository<InventoryItem, Long> {

    List<InventoryItem> findByDepartment(String department);

    List<InventoryItem> findByStatus(ItemStatus status);

    List<InventoryItem> findByCustodianId(Long custodianId);

    List<InventoryItem> findByDepartmentAndStatus(String department, ItemStatus status);

    Optional<InventoryItem> findByAssetTagNumber(String assetTagNumber);

    long countByDepartment(String department);
    long countByDepartmentAndStatus(String department, ItemStatus status);

    List<InventoryItem> findByAssetCategory(String assetCategory);

    long countByAssetCategory(String assetCategory);

    @Query("SELECT DISTINCT i.department FROM InventoryItem i WHERE i.department IS NOT NULL AND i.department <> '' ORDER BY i.department")
    List<String> findDistinctActiveDepartments();
}
