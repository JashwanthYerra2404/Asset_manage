package com.assetverification.verification;

import com.assetverification.cycle.CycleRepository;
import com.assetverification.cycle.VerificationCycle;
import com.assetverification.inventory.InventoryItem;
import com.assetverification.inventory.InventoryItem.ItemStatus;
import com.assetverification.inventory.InventoryRepository;
import com.assetverification.notification.NotificationProducer;
import com.assetverification.notification.NotificationType;
import com.assetverification.storage.S3StorageService;
import com.assetverification.user.User;
import com.assetverification.user.UserRepository;
import com.assetverification.user.UserRole;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class VerificationService {

    private static final Logger log = LoggerFactory.getLogger(VerificationService.class);

    private final VerificationRepository verificationRepository;
    private final InventoryRepository inventoryRepository;
    private final S3StorageService storageService;
    private final CycleRepository cycleRepository;
    private final UserRepository userRepository;
    private final NotificationProducer notificationProducer;

    public VerificationService(VerificationRepository verificationRepository, InventoryRepository inventoryRepository,
            S3StorageService storageService, CycleRepository cycleRepository, UserRepository userRepository,
            NotificationProducer notificationProducer) {
        this.verificationRepository = verificationRepository;
        this.inventoryRepository = inventoryRepository;
        this.storageService = storageService;
        this.cycleRepository = cycleRepository;
        this.userRepository = userRepository;
        this.notificationProducer = notificationProducer;
    }

    public List<VerificationTask> getTasksByCycle(Long cycleId) {
        return verificationRepository.findByCycleId(cycleId);
    }

    public List<VerificationTask> getTasksByVerifier(Long verifierId) {
        return verificationRepository.findByVerifierId(verifierId);
    }

    public List<VerificationTask> getPendingTasksByVerifier(Long verifierId) {
        return verificationRepository.findByVerifierIdAndSubmitted(verifierId, false);
    }

    public VerificationTask getTaskById(Long id) {
        return verificationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Verification task not found with id: " + id));
    }

    public VerificationTask getTaskByItemId(Long itemId) {
        return verificationRepository.findFirstByInventoryItemIdOrderByCreatedAtDesc(itemId);
    }

    public VerificationTask submitVerification(Long taskId, ItemStatus status, String remarks, String comments) {
        VerificationTask task = getTaskById(taskId);
        task.setStatus(status);
        task.setRemarks(remarks);
        task.setComments(comments);
        task.setSubmitted(true);
        task.setVerifiedAt(LocalDateTime.now());
        InventoryItem item = inventoryRepository.findById(task.getInventoryItemId()).orElse(null);
        if (item != null) {
            item.setStatus(status);
            if (remarks != null)
                item.setVerificationRemarks(remarks);
            if (comments != null)
                item.setComments(comments);
            inventoryRepository.save(item);
        }
        VerificationTask saved = verificationRepository.save(task);

        // --- TRIGGER 2: Check if ALL tasks in this cycle are now submitted ---
        checkAndNotifyAllVerified(task.getCycleId());

        return saved;
    }

    @Transactional
    public void bulkSubmitVerification(List<Long> taskIds, ItemStatus status, String remarks, String comments) {
        List<VerificationTask> tasks = verificationRepository.findAllById(taskIds);
        List<Long> itemIds = tasks.stream().map(VerificationTask::getInventoryItemId).toList();
        List<InventoryItem> items = inventoryRepository.findAllById(itemIds);

        LocalDateTime now = LocalDateTime.now();
        Set<Long> cycleIds = new HashSet<>();
        for (VerificationTask task : tasks) {
            task.setStatus(status);
            task.setRemarks(remarks);
            task.setComments(comments);
            task.setSubmitted(true);
            task.setVerifiedAt(now);
            cycleIds.add(task.getCycleId());
        }

        for (InventoryItem item : items) {
            item.setStatus(status);
            if (remarks != null) item.setVerificationRemarks(remarks);
            if (comments != null) item.setComments(comments);
        }

        verificationRepository.saveAll(tasks);
        inventoryRepository.saveAll(items);

        // --- TRIGGER 2: Check each affected cycle ---
        for (Long cycleId : cycleIds) {
            checkAndNotifyAllVerified(cycleId);
        }
    }

    /**
     * Check if all tasks in a cycle are submitted. If yes, notify custodians.
     * (TRIGGER 2: All verified → Custodian)
     */
    private void checkAndNotifyAllVerified(Long cycleId) {
        try {
            long totalTasks = verificationRepository.countByCycleId(cycleId);
            long submittedTasks = verificationRepository.countByCycleIdAndSubmitted(cycleId, true);

            if (totalTasks > 0 && totalTasks == submittedTasks) {
                VerificationCycle cycle = cycleRepository.findById(cycleId).orElse(null);
                if (cycle == null) return;

                // Find custodians of the department
                List<User> custodians = userRepository.findByRoleAndDepartment(UserRole.CUSTODIAN, cycle.getDepartment());
                if (custodians.isEmpty()) {
                    log.warn("No custodians found for department '{}' — skipping all-verified notification", cycle.getDepartment());
                    return;
                }

                Map<String, String> data = new HashMap<>();
                data.put("cycleName", cycle.getName());
                data.put("department", cycle.getDepartment());
                data.put("totalItems", String.valueOf(totalTasks));
                notificationProducer.sendToAll(
                        NotificationType.ALL_VERIFIED,
                        custodians,
                        "All Assets Verified — " + cycle.getName(),
                        data
                );
            }
        } catch (Exception e) {
            log.error("Failed to send all-verified notification for cycle {}: {}", cycleId, e.getMessage(), e);
        }
    }

    public VerificationTask uploadImage(Long taskId, MultipartFile file) throws Exception {
        VerificationTask task = getTaskById(taskId);
        String imageUrl = storageService.uploadImage(file);
        String existingKeys = task.getImageKeys();
        task.setImageKeys(existingKeys != null && !existingKeys.isEmpty() ? existingKeys + "," + imageUrl : imageUrl);
        return verificationRepository.save(task);
    }

    public String[] getImageUrls(Long taskId) {
        VerificationTask task = getTaskById(taskId);
        if (task.getImageKeys() == null || task.getImageKeys().isEmpty())
            return new String[0];
        return task.getImageKeys().split(",");
    }

    public VerificationTask acceptVerification(Long taskId) {
        VerificationTask t = getTaskById(taskId);
        t.setCustodianAccepted(true);
        VerificationTask saved = verificationRepository.save(t);

        // --- TRIGGER 3: Check if ALL tasks in this cycle are custodian-accepted ---
        checkAndNotifyCustodianApproved(t.getCycleId());

        return saved;
    }

    @Transactional
    public void bulkAcceptVerification(List<Long> taskIds) {
        List<VerificationTask> tasks = verificationRepository.findAllById(taskIds);
        Set<Long> cycleIds = new HashSet<>();
        for (VerificationTask task : tasks) {
            task.setCustodianAccepted(true);
            cycleIds.add(task.getCycleId());
        }
        verificationRepository.saveAll(tasks);

        // --- TRIGGER 3: Check each affected cycle ---
        for (Long cycleId : cycleIds) {
            checkAndNotifyCustodianApproved(cycleId);
        }
    }

    /**
     * Check if all submitted tasks in a cycle are custodian-accepted.
     * If yes, notify the coordinator (cycle creator).
     * (TRIGGER 3: Custodian approved → Coordinator)
     */
    private void checkAndNotifyCustodianApproved(Long cycleId) {
        try {
            List<VerificationTask> allTasks = verificationRepository.findByCycleId(cycleId);
            if (allTasks.isEmpty()) return;

            // Check if ALL submitted tasks have custodianAccepted = true
            boolean allAccepted = allTasks.stream()
                    .filter(VerificationTask::isSubmitted)
                    .allMatch(t -> Boolean.TRUE.equals(t.getCustodianAccepted()));

            long submittedCount = allTasks.stream().filter(VerificationTask::isSubmitted).count();

            if (allAccepted && submittedCount > 0 && submittedCount == allTasks.size()) {
                VerificationCycle cycle = cycleRepository.findById(cycleId).orElse(null);
                if (cycle == null || cycle.getCreatedBy() == null) return;

                User coordinator = userRepository.findById(cycle.getCreatedBy()).orElse(null);
                if (coordinator == null) return;

                Map<String, String> data = new HashMap<>();
                data.put("cycleName", cycle.getName());
                data.put("department", cycle.getDepartment());
                notificationProducer.send(
                        NotificationType.CUSTODIAN_APPROVED,
                        coordinator.getEmail(),
                        coordinator.getFullName() != null ? coordinator.getFullName() : coordinator.getUsername(),
                        "Custodian Approved Verification — " + cycle.getName(),
                        data
                );
            }
        } catch (Exception e) {
            log.error("Failed to send custodian-approved notification for cycle {}: {}", cycleId, e.getMessage(), e);
        }
    }

    public List<VerificationTask> getTasksByCustodian(Long custodianId) {
        List<InventoryItem> items = inventoryRepository.findByCustodianId(custodianId);
        List<Long> itemIds = items.stream().map(InventoryItem::getId).toList();
        if (itemIds.isEmpty()) return Collections.emptyList();
        return verificationRepository.findByInventoryItemIdIn(itemIds);
    }

    public VerificationTask rejectVerification(Long taskId) {
        VerificationTask t = getTaskById(taskId);
        t.setCustodianAccepted(false);
        return verificationRepository.save(t);
    }

    public long getCompletionPercentage(Long cycleId) {
        long total = verificationRepository.countByCycleId(cycleId);
        if (total == 0)
            return 0;
        return (verificationRepository.countByCycleIdAndSubmitted(cycleId, true) * 100) / total;
    }
}
