package com.gridguard.backend.repository;

import com.gridguard.backend.model.Alert;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AlertRepository extends JpaRepository<Alert, Long> {

    List<Alert> findByStatus(String status);

    boolean existsByAsset_IdAndStatusAndMessageStartingWith(
        Long assetId,
        String status,
        String messagePrefix
    );

    long countByAsset_Id(Long assetId);
}
