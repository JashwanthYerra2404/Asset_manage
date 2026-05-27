package com.assetverification.cycle;

import com.assetverification.cycle.VerificationCycle.CycleStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface CycleRepository extends JpaRepository<VerificationCycle, Long> {

    List<VerificationCycle> findByStatus(CycleStatus status);

    List<VerificationCycle> findByDepartment(String department);

    List<VerificationCycle> findByCreatedBy(Long userId);

    List<VerificationCycle> findByFinancialYear(String financialYear);

    List<VerificationCycle> findByDepartmentAndFinancialYear(String department, String financialYear);
}
