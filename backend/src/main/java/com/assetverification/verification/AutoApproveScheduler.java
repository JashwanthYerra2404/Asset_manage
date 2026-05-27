package com.assetverification.verification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Scheduled task that auto-approves verification tasks on behalf of custodians
 * if they haven't acted within 48 hours of the verifier submitting.
 */
@Component
public class AutoApproveScheduler {

    private static final Logger log = LoggerFactory.getLogger(AutoApproveScheduler.class);
    private static final int AUTO_APPROVE_HOURS = 48;

    private final VerificationRepository verificationRepository;

    public AutoApproveScheduler(VerificationRepository verificationRepository) {
        this.verificationRepository = verificationRepository;
    }

    /**
     * Runs every hour. Finds tasks that are submitted by verifier but custodian
     * hasn't accepted/rejected within 48 hours, then auto-accepts them.
     */
    @Scheduled(fixedRate = 3600000) // every 1 hour
    @Transactional
    public void autoApproveStaleTasks() {
        LocalDateTime cutoff = LocalDateTime.now().minusHours(AUTO_APPROVE_HOURS);
        List<VerificationTask> staleTasks = verificationRepository.findStaleCustodianPendingTasks(cutoff);

        if (!staleTasks.isEmpty()) {
            log.info("Auto-approving {} custodian-pending tasks (older than {}h)", staleTasks.size(), AUTO_APPROVE_HOURS);
            for (VerificationTask task : staleTasks) {
                task.setCustodianAccepted(true);
            }
            verificationRepository.saveAll(staleTasks);
            log.info("Auto-approval complete for {} tasks", staleTasks.size());
        }
    }
}
