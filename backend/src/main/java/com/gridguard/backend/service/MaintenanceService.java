
package com.gridguard.backend.service;

import com.gridguard.backend.model.Maintenance;
import com.gridguard.backend.repository.MaintenanceRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class MaintenanceService {

    private final MaintenanceRepository maintenanceRepository;

    public MaintenanceService(MaintenanceRepository maintenanceRepository) {
        this.maintenanceRepository = maintenanceRepository;
    }

    public List<Maintenance> getAllMaintenance() {
        return maintenanceRepository.findAll();
    }

    public List<Maintenance> getPendingMaintenance() {
        return maintenanceRepository.findByStatus("PENDING");
    }

    public Optional<Maintenance> getMaintenanceById(Long id) {
        return maintenanceRepository.findById(id);
    }

    public Maintenance createMaintenance(Maintenance maintenance) {
        return maintenanceRepository.save(maintenance);
    }

    public Optional<Maintenance> updateMaintenanceStatus(Long id, String status) {
        return maintenanceRepository.findById(id).map(record -> {
            record.setStatus(status);
            return maintenanceRepository.save(record);
        });
    }

    public void deleteMaintenance(Long id) {
        maintenanceRepository.deleteById(id);
    }
}
