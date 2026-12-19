package com.gridguard.backend.controller;

import com.gridguard.backend.exception.ResourceNotFoundException;
import com.gridguard.backend.model.Maintenance;
import com.gridguard.backend.service.MaintenanceService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/maintenance")
public class MaintenanceController {

    private final MaintenanceService maintenanceService;

    public MaintenanceController(MaintenanceService maintenanceService) {
        this.maintenanceService = maintenanceService;
    }

    @GetMapping
    public List<Maintenance> getAllMaintenance() {
        return maintenanceService.getAllMaintenance();
    }

    @GetMapping("/pending")
    public List<Maintenance> getPendingMaintenance() {
        return maintenanceService.getPendingMaintenance();
    }

    @GetMapping("/{id}")
    public Maintenance getMaintenanceById(@PathVariable Long id) {
        return maintenanceService.getMaintenanceById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Maintenance record", id));
    }

    @PostMapping
    public Maintenance createMaintenance(@RequestBody Maintenance maintenance) {
        return maintenanceService.createMaintenance(maintenance);
    }

    @PutMapping("/{id}/status")
    public Maintenance updateStatus(@PathVariable Long id, @RequestParam String status) {
        return maintenanceService.updateMaintenanceStatus(id, status);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMaintenance(@PathVariable Long id) {
        maintenanceService.deleteMaintenance(id);
        return ResponseEntity.noContent().build();
    }
}
