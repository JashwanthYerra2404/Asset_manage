package com.assetverification.cycle;

import com.assetverification.cycle.VerificationCycle.CycleStatus;
import com.assetverification.department.DepartmentConstants;
import com.assetverification.inventory.InventoryItem;
import com.assetverification.inventory.InventoryRepository;
import com.assetverification.notification.NotificationProducer;
import com.assetverification.notification.NotificationType;
import com.assetverification.verification.VerificationTask;
import com.assetverification.verification.VerificationRepository;
import com.assetverification.user.User;
import com.assetverification.user.UserRepository;
import com.assetverification.user.UserRole;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class CycleService {

    private static final Logger log = LoggerFactory.getLogger(CycleService.class);

    private final CycleRepository cycleRepository;
    private final InventoryRepository inventoryRepository;
    private final VerificationRepository verificationRepository;
    private final com.assetverification.dispute.DisputeService disputeService;
    private final com.assetverification.storage.S3StorageService storageService;
    private final UserRepository userRepository;
    private final NotificationProducer notificationProducer;

    public CycleService(CycleRepository cycleRepository, InventoryRepository inventoryRepository,
            VerificationRepository verificationRepository, com.assetverification.dispute.DisputeService disputeService,
            com.assetverification.storage.S3StorageService storageService, UserRepository userRepository,
            NotificationProducer notificationProducer) {
        this.cycleRepository = cycleRepository;
        this.inventoryRepository = inventoryRepository;
        this.verificationRepository = verificationRepository;
        this.disputeService = disputeService;
        this.storageService = storageService;
        this.userRepository = userRepository;
        this.notificationProducer = notificationProducer;
    }

    public List<VerificationCycle> getAllCycles() {
        return cycleRepository.findAll();
    }

    public VerificationCycle getCycleById(Long id) {
        return cycleRepository.findById(id).orElseThrow(() -> new RuntimeException("Cycle not found with id: " + id));
    }

    public List<VerificationCycle> getCyclesByDepartment(String department) {
        return cycleRepository.findByDepartment(department);
    }

    public List<VerificationCycle> getCyclesByStatus(CycleStatus status) {
        return cycleRepository.findByStatus(status);
    }

    public boolean hasHodForDepartment(String department) {
        return !userRepository.findByRoleAndDepartment(UserRole.HOD, department).isEmpty();
    }

    public VerificationCycle createCycle(VerificationCycle cycle) {
        cycle.setStatus(CycleStatus.DRAFT);
        cycle.setDepartment(DepartmentConstants.normalize(cycle.getDepartment()));
        return cycleRepository.save(cycle);
    }

    @Transactional
    public VerificationCycle assignTasksAndStart(Long cycleId, List<Long> verifierIds) {
        if (verifierIds == null || verifierIds.isEmpty()) {
            throw new RuntimeException("At least one verifier must be selected.");
        }
        
        VerificationCycle cycle = getCycleById(cycleId);
        List<InventoryItem> allItems = inventoryRepository.findByDepartment(cycle.getDepartment());
        
        // Find items already in active cycles
        List<Long> activeItemIds = verificationRepository.findInventoryItemIdsInActiveCycles();
        
        // Filter out items already in active cycles
        List<InventoryItem> itemsToAssign = allItems.stream()
            .filter(item -> !activeItemIds.contains(item.getId()))
            .collect(Collectors.toList());

        if (itemsToAssign.isEmpty()) {
            throw new RuntimeException("All assets in this department are already part of other active verification cycles.");
        }
        
        List<VerificationTask> tasksToSave = new ArrayList<>();
        for (int i = 0; i < itemsToAssign.size(); i++) {
            InventoryItem item = itemsToAssign.get(i);
            // Distribute tasks among verifiers (round-robin)
            Long verifierId = verifierIds.get(i % verifierIds.size());
            
            VerificationTask task = VerificationTask.builder()
                    .cycleId(cycleId)
                    .inventoryItemId(item.getId())
                    .verifierId(verifierId)
                    .submitted(false)
                    .build();
            tasksToSave.add(task);
        }
        
        verificationRepository.saveAll(tasksToSave);
        cycle.setTotalItems(itemsToAssign.size());
        cycle.setVerifiedItems(0);
        cycle.setStatus(CycleStatus.IN_PROGRESS);
        VerificationCycle savedCycle = cycleRepository.save(cycle);

        // --- TRIGGER 1: Notify all assigned verifiers ---
        try {
            List<User> verifiers = userRepository.findAllById(verifierIds);
            Map<String, String> data = new HashMap<>();
            data.put("cycleName", savedCycle.getName());
            data.put("department", savedCycle.getDepartment());
            data.put("startDate", savedCycle.getStartDate() != null ? savedCycle.getStartDate().toString() : LocalDate.now().toString());
            data.put("totalItems", String.valueOf(itemsToAssign.size()));
            notificationProducer.sendToAll(
                    NotificationType.CYCLE_STARTED,
                    verifiers,
                    "Verification Cycle Started — " + savedCycle.getName(),
                    data
            );
        } catch (Exception e) {
            log.error("Failed to send cycle-started notifications for cycle {}: {}", cycleId, e.getMessage(), e);
        }

        return savedCycle;
    }

    public VerificationCycle startCycle(Long id) {
        VerificationCycle c = getCycleById(id);
        c.setStatus(CycleStatus.IN_PROGRESS);
        return cycleRepository.save(c);
    }

    public VerificationCycle submitByVerifier(Long id, Long verifierId, String signatureBase64) {
        VerificationCycle c = getCycleById(id);

        // --- ISSUE 4: Prevent duplicate signature for the same cycle ---
        String signed = c.getSignedVerifiers();
        if (signed != null && !signed.isEmpty()) {
            Set<String> signedSet = new LinkedHashSet<>(Arrays.asList(signed.split(",")));
            signedSet.remove("");
            if (signedSet.contains(String.valueOf(verifierId))) {
                throw new RuntimeException("You have already signed the verification report for this cycle.");
            }
        }

        if (signatureBase64 != null && !signatureBase64.isEmpty()) {
            try {
                String url = storageService.uploadImage(signatureBase64, "verifier_sig_" + id + "_" + verifierId + "_" + System.currentTimeMillis());
                c.setVerifierSignatureUrl(url); // Keep for legacy/single-sig backward compatibility
                
                // Track which verifier signed
                if (signed == null) signed = "";
                Set<String> signedSet = new LinkedHashSet<>(Arrays.asList(signed.split(",")));
                signedSet.remove("");
                
                // Track signature URLs
                String urls = c.getVerifierSignatureUrls();
                if (urls == null) urls = "";
                List<String> urlList = new ArrayList<>(Arrays.asList(urls.split(",")));
                urlList.remove("");

                signedSet.add(String.valueOf(verifierId));
                urlList.add(url);
                
                c.setSignedVerifiers(String.join(",", signedSet));
                c.setVerifierSignatureUrls(String.join(",", urlList));
                
            } catch (RuntimeException re) {
                throw re;
            } catch (Exception e) {
                throw new RuntimeException("Failed to upload verifier signature", e);
            }
        }
        VerificationCycle savedCycle = cycleRepository.save(c);

        // --- ISSUE 3: Notify custodians when ALL verifiers for this cycle have signed ---
        try {
            // Determine all unique verifier IDs assigned to this cycle
            List<VerificationTask> cycleTasks = verificationRepository.findByCycleId(id);
            Set<String> allAssignedVerifiers = new LinkedHashSet<>();
            for (VerificationTask t : cycleTasks) {
                allAssignedVerifiers.add(String.valueOf(t.getVerifierId()));
            }

            // Check how many have signed
            String currentSigned = savedCycle.getSignedVerifiers();
            Set<String> currentSignedSet = new LinkedHashSet<>();
            if (currentSigned != null && !currentSigned.isEmpty()) {
                currentSignedSet.addAll(Arrays.asList(currentSigned.split(",")));
                currentSignedSet.remove("");
            }

            // Also check if all tasks are submitted
            long totalTasks = verificationRepository.countByCycleId(id);
            long submittedTasks = verificationRepository.countByCycleIdAndSubmitted(id, true);
            boolean allTasksSubmitted = totalTasks > 0 && totalTasks == submittedTasks;

            if (allTasksSubmitted && currentSignedSet.containsAll(allAssignedVerifiers)) {
                // All verifiers have signed and all tasks are submitted — notify custodians
                List<User> custodians = userRepository.findByRoleAndDepartment(UserRole.CUSTODIAN, savedCycle.getDepartment());
                if (!custodians.isEmpty()) {
                    Map<String, String> data = new HashMap<>();
                    data.put("cycleName", savedCycle.getName());
                    data.put("department", savedCycle.getDepartment());
                    data.put("totalItems", String.valueOf(totalTasks));
                    notificationProducer.sendToAll(
                            NotificationType.ALL_VERIFIED,
                            custodians,
                            "All Assets Verified — " + savedCycle.getName(),
                            data
                    );
                }
            }
        } catch (Exception e) {
            log.error("Failed to send all-verified notification after signature for cycle {}: {}", id, e.getMessage(), e);
        }

        return savedCycle;
    }

    public VerificationCycle submitToHod(Long id) {
        if (disputeService.hasOpenDisputes(id)) {
            throw new RuntimeException("Cannot submit cycle: There are unresolved disputes from custodians.");
        }
        VerificationCycle c = getCycleById(id);

        // Check if an HOD exists for this cycle's department
        List<User> hodUsers = userRepository.findByRoleAndDepartment(UserRole.HOD, c.getDepartment());
        if (hodUsers.isEmpty()) {
            throw new RuntimeException("No HOD found for department '" + c.getDepartment() + "'. Please ask the Admin to create an HOD for this department before forwarding.");
        }

        c.setStatus(CycleStatus.PENDING_HOD);
        c.setVerifiedItems((int) verificationRepository.countByCycleIdAndSubmitted(id, true));
        VerificationCycle savedCycle = cycleRepository.save(c);

        // --- TRIGGER 4: Notify HOD(s) that cycle has been forwarded ---
        try {
            // Get the coordinator name
            String coordinatorName = "Coordinator";
            if (savedCycle.getCreatedBy() != null) {
                coordinatorName = userRepository.findById(savedCycle.getCreatedBy())
                        .map(u -> u.getFullName() != null ? u.getFullName() : u.getUsername())
                        .orElse("Coordinator");
            }
            Map<String, String> data = new HashMap<>();
            data.put("cycleName", savedCycle.getName());
            data.put("department", savedCycle.getDepartment());
            data.put("coordinatorName", coordinatorName);
            notificationProducer.sendToAll(
                    NotificationType.FORWARDED_TO_HOD,
                    hodUsers,
                    "Verification Cycle Submitted for Review — " + savedCycle.getName(),
                    data
            );
        } catch (Exception e) {
            log.error("Failed to send forwarded-to-hod notifications for cycle {}: {}", id, e.getMessage(), e);
        }

        return savedCycle;
    }

    @Transactional
    public VerificationCycle completeCycle(Long id, String hodSignatureBase64) {
        VerificationCycle c = getCycleById(id);
        
        if (hodSignatureBase64 != null && !hodSignatureBase64.isEmpty()) {
            try {
                String url = storageService.uploadImage(hodSignatureBase64, "hod_sig_" + id + "_" + System.currentTimeMillis());
                c.setHodSignatureUrl(url);
            } catch (Exception e) {
                throw new RuntimeException("Failed to upload HOD signature", e);
            }
        }

        c.setStatus(CycleStatus.PENDING_ADMIN);
        VerificationCycle savedCycle = cycleRepository.save(c);

        // --- TRIGGER 5: Notify all admins that HOD has approved ---
        try {
            List<User> admins = userRepository.findByRole(UserRole.ADMIN);
            Map<String, String> data = new HashMap<>();
            data.put("cycleName", savedCycle.getName());
            data.put("department", savedCycle.getDepartment());
            notificationProducer.sendToAll(
                    NotificationType.HOD_APPROVED,
                    admins,
                    "HOD Approved — Pending Finalization — " + savedCycle.getName(),
                    data
            );
        } catch (Exception e) {
            log.error("Failed to send hod-approved notifications for cycle {}: {}", id, e.getMessage(), e);
        }

        return savedCycle;
    }

    @Transactional
    public VerificationCycle finalizeCycle(Long id) {
        VerificationCycle c = getCycleById(id);

        List<VerificationTask> tasks = verificationRepository.findByCycleId(id);
        if (tasks != null && !tasks.isEmpty()) {
            List<Long> itemIds = tasks.stream()
                .filter(t -> t.isSubmitted() && t.getStatus() != null)
                .map(VerificationTask::getInventoryItemId)
                .toList();
                
            if (!itemIds.isEmpty()) {
                List<InventoryItem> itemsToUpdate = inventoryRepository.findAllById(itemIds);
                Map<Long, VerificationTask> taskMap = new HashMap<>();
                for (VerificationTask t : tasks) {
                    taskMap.put(t.getInventoryItemId(), t);
                }
                
                for (InventoryItem item : itemsToUpdate) {
                    VerificationTask task = taskMap.get(item.getId());
                    if (task != null) {
                        item.setStatus(task.getStatus());
                        if (task.getRemarks() != null && !task.getRemarks().isEmpty()) {
                            item.setVerificationRemarks(task.getRemarks());
                        }
                    }
                }
                inventoryRepository.saveAll(itemsToUpdate);
            }
        }
        
        c.setEndDate(LocalDate.now());
        c.setStatus(CycleStatus.COMPLETE);
        return cycleRepository.save(c);
    }

    @Transactional
    public VerificationCycle sendForRecheck(Long id) {
        VerificationCycle c = getCycleById(id);
        // Delete all existing verification tasks — cycle restarts from scratch
        List<VerificationTask> tasks = verificationRepository.findByCycleId(id);
        if (tasks != null && !tasks.isEmpty()) {
            verificationRepository.deleteAll(tasks);
        }
        // Reset counters and signatures
        c.setTotalItems(0);
        c.setVerifiedItems(0);
        c.setVerifierSignatureUrl(null);
        c.setSignedVerifiers("");
        c.setVerifierSignatureUrls("");
        c.setHodSignatureUrl(null);
        c.setStatus(CycleStatus.DRAFT);
        return cycleRepository.save(c);
    }

    @Transactional
    public void deleteCycle(Long id) {
        List<VerificationTask> tasks = verificationRepository.findByCycleId(id);
        if (tasks != null && !tasks.isEmpty()) {
            verificationRepository.deleteAll(tasks);
        }
        cycleRepository.deleteById(id);
    }
}
