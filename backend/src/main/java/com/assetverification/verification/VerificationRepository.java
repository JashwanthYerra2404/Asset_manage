package com.assetverification.verification;

import com.assetverification.inventory.InventoryItem.ItemStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface VerificationRepository extends JpaRepository<VerificationTask, Long> {

    List<VerificationTask> findByCycleId(Long cycleId);

    List<VerificationTask> findByVerifierId(Long verifierId);

    VerificationTask findFirstByInventoryItemIdOrderByCreatedAtDesc(Long inventoryItemId);

    List<VerificationTask> findByCycleIdAndStatus(Long cycleId, ItemStatus status);

    List<VerificationTask> findByVerifierIdAndSubmitted(Long verifierId, boolean submitted);

    List<VerificationTask> findByCycleIdAndSubmitted(Long cycleId, boolean submitted);

    long countByCycleId(Long cycleId);

    long countByCycleIdAndSubmitted(Long cycleId, boolean submitted);

    List<VerificationTask> findByInventoryItemIdIn(List<Long> inventoryItemIds);

    @org.springframework.data.jpa.repository.Query("SELECT vt.inventoryItemId FROM VerificationTask vt WHERE vt.cycleId IN (SELECT vc.id FROM VerificationCycle vc WHERE vc.status != 'COMPLETE')")
    List<Long> findInventoryItemIdsInActiveCycles();

    @Query("SELECT vt FROM VerificationTask vt WHERE vt.submitted = true AND vt.custodianAccepted IS NULL AND vt.updatedAt < :cutoff")
    List<VerificationTask> findStaleCustodianPendingTasks(@Param("cutoff") LocalDateTime cutoff);
}
