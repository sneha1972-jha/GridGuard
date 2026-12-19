package com.gridguard.backend.repository;

import com.gridguard.backend.model.Maintenance;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MaintenanceRepository extends JpaRepository<Maintenance, Long> {

    List<Maintenance> findByStatus(String status);

    long countByAsset_Id(Long assetId);

    List<Maintenance> findByStatusIn(List<String> statuses);
}
