package com.assetverification.dispute;

import com.assetverification.dispute.Dispute.DisputeStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface DisputeRepository extends JpaRepository<Dispute, Long> {

    List<Dispute> findByVerificationTaskId(Long verificationTaskId);

    List<Dispute> findByStatus(DisputeStatus status);

    List<Dispute> findByRaisedById(Long userId);

    long countByStatus(DisputeStatus status);

    List<Dispute> findByVerificationTaskIdIn(List<Long> taskIds);

    long countByVerificationTaskIdInAndStatus(List<Long> taskIds, DisputeStatus status);
}
