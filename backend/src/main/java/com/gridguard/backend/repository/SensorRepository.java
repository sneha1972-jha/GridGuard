package com.gridguard.backend.repository;

import com.gridguard.backend.model.Sensor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface SensorRepository extends JpaRepository<Sensor, Long> {

    // The most recent reading of each asset. Readings are ordered by id (an
    // identity column, so it grows with every insert) because readings stored
    // before recorded_at existed have no timestamp.
    @Query("""
            select s from Sensor s
            where s.id in (
                select max(latest.id) from Sensor latest
                where latest.asset is not null
                group by latest.asset.id)
            order by s.asset.id
            """)
    List<Sensor> findLatestPerAsset();

    // Newest first; the page size limits how many readings are returned.
    List<Sensor> findByAsset_IdOrderByIdDesc(Long assetId, Pageable pageable);

    long countByAsset_Id(Long assetId);
}
