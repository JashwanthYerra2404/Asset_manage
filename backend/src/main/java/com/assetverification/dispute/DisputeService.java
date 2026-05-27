package com.assetverification.dispute;

import com.assetverification.dispute.Dispute.DisputeStatus;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class DisputeService {

    private final DisputeRepository disputeRepository;
    private final com.assetverification.verification.VerificationRepository verificationRepository;

    public DisputeService(DisputeRepository disputeRepository,
                          com.assetverification.verification.VerificationRepository verificationRepository) {
        this.disputeRepository = disputeRepository;
        this.verificationRepository = verificationRepository;
    }

    public List<Dispute> getDisputesByCycle(Long cycleId) {
        List<com.assetverification.verification.VerificationTask> tasks = verificationRepository.findByCycleId(cycleId);
        if (tasks.isEmpty()) return java.util.Collections.emptyList();
        List<Long> taskIds = tasks.stream().map(com.assetverification.verification.VerificationTask::getId).toList();
        return disputeRepository.findByVerificationTaskIdIn(taskIds);
    }

    public boolean hasOpenDisputes(Long cycleId) {
        List<com.assetverification.verification.VerificationTask> tasks = verificationRepository.findByCycleId(cycleId);
        if (tasks.isEmpty()) return false;
        List<Long> taskIds = tasks.stream().map(com.assetverification.verification.VerificationTask::getId).toList();
        return disputeRepository.countByVerificationTaskIdInAndStatus(taskIds, DisputeStatus.OPEN) > 0;
    }

    public List<Dispute> getAllDisputes() {
        return disputeRepository.findAll();
    }

    public Dispute getDisputeById(Long id) {
        return disputeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Dispute not found with id: " + id));
    }

    public List<Dispute> getDisputesByTask(Long taskId) {
        return disputeRepository.findByVerificationTaskId(taskId);
    }

    public List<Dispute> getDisputesByStatus(DisputeStatus status) {
        return disputeRepository.findByStatus(status);
    }

    public List<Dispute> getOpenDisputes() {
        return disputeRepository.findByStatus(DisputeStatus.OPEN);
    }

    @org.springframework.transaction.annotation.Transactional
    public Dispute raiseDispute(Long verificationTaskId, Long raisedById, String reason, String evidence) {
        Dispute dispute = Dispute.builder().verificationTaskId(verificationTaskId).raisedById(raisedById).reason(reason)
                .evidence(evidence).status(DisputeStatus.OPEN).build();
        
        com.assetverification.verification.VerificationTask task = verificationRepository.findById(verificationTaskId).orElse(null);
        if (task != null) {
            task.setCustodianAccepted(false);
            verificationRepository.save(task);
        }
                
        return disputeRepository.save(dispute);
    }

    public Dispute resolveDispute(Long disputeId, String resolution, Long resolvedById) {
        Dispute d = getDisputeById(disputeId);
        d.setStatus(DisputeStatus.RESOLVED);
        d.setResolution(resolution);
        d.setResolvedById(resolvedById);
        return disputeRepository.save(d);
    }

    public Dispute rejectDispute(Long disputeId, String resolution, Long resolvedById) {
        Dispute d = getDisputeById(disputeId);
        d.setStatus(DisputeStatus.REJECTED);
        d.setResolution(resolution);
        d.setResolvedById(resolvedById);
        return disputeRepository.save(d);
    }
}
