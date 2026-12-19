package com.gridguard.backend.service;

import com.gridguard.backend.exception.InvalidRequestException;
import com.gridguard.backend.exception.ResourceNotFoundException;
import com.gridguard.backend.exception.StatusValues;
import com.gridguard.backend.model.Maintenance;
import com.gridguard.backend.repository.AssetRepository;
import com.gridguard.backend.repository.MaintenanceRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class MaintenanceService {

    public static final String PENDING = "PENDING";
    // The values the frontend offers (frontend/src/lib/maintenance.js).
    public static final List<String> STATUSES = List.of(PENDING, "IN_PROGRESS", "COMPLETED");
    // Work that is planned or under way (not yet COMPLETED).
    public static final List<String> OPEN_STATUSES = List.of(PENDING, "IN_PROGRESS");

    private final MaintenanceRepository maintenanceRepository;
    private final AssetRepository assetRepository;

    public MaintenanceService(MaintenanceRepository maintenanceRepository,
                              AssetRepository assetRepository) {
        this.maintenanceRepository = maintenanceRepository;
        this.assetRepository = assetRepository;
    }

    public List<Maintenance> getAllMaintenance() {
        return maintenanceRepository.findAll();
    }

    public List<Maintenance> getPendingMaintenance() {
        return maintenanceRepository.findByStatus(PENDING);
    }

    public Optional<Maintenance> getMaintenanceById(Long id) {
        return maintenanceRepository.findById(id);
    }

    public Maintenance createMaintenance(Maintenance maintenance) {
        if (maintenance.getDescription() == null || maintenance.getDescription().isBlank()) {
            throw new InvalidRequestException("description is required");
        }
        if (maintenance.getScheduledDate() == null) {
            throw new InvalidRequestException("scheduledDate is required");
        }
        if (maintenance.getAsset() == null || maintenance.getAsset().getId() == null) {
            throw new InvalidRequestException("asset.id is required");
        }
        Long assetId = maintenance.getAsset().getId();
        maintenance.setAsset(assetRepository.findById(assetId)
                .orElseThrow(() -> new ResourceNotFoundException("Asset", assetId)));
        maintenance.setStatus(maintenance.getStatus() == null
                ? PENDING : StatusValues.normalize(maintenance.getStatus(), STATUSES));
        return maintenanceRepository.save(maintenance);
    }

    public Maintenance updateMaintenanceStatus(Long id, String requestedStatus) {
        String status = StatusValues.normalize(requestedStatus, STATUSES);
        Maintenance record = maintenanceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Maintenance record", id));
        record.setStatus(status);
        return maintenanceRepository.save(record);
    }

    public void deleteMaintenance(Long id) {
        if (!maintenanceRepository.existsById(id)) {
            throw new ResourceNotFoundException("Maintenance record", id);
        }
        maintenanceRepository.deleteById(id);
    }
}
