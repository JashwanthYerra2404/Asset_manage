package com.assetverification.transfer;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AssetTransferRepository extends JpaRepository<AssetTransferRequest, Long> {
    List<AssetTransferRequest> findByFromCustodianId(Long fromCustodianId);
    List<AssetTransferRequest> findByStatus(AssetTransferRequest.TransferStatus status);
    List<AssetTransferRequest> findByFromCustodianIdOrToCustodianId(Long fromId, Long toId);
}
