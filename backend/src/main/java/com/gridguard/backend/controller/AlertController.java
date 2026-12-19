package com.gridguard.backend.controller;

import com.gridguard.backend.exception.ResourceNotFoundException;
import com.gridguard.backend.model.Alert;
import com.gridguard.backend.service.AlertService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/alerts")
public class AlertController {

    private final AlertService alertService;

    public AlertController(AlertService alertService) {
        this.alertService = alertService;
    }

    @GetMapping
    public List<Alert> getAllAlerts() {
        return alertService.getAllAlerts();
    }

    @GetMapping("/active")
    public List<Alert> getActiveAlerts() {
        return alertService.getActiveAlerts();
    }

    @GetMapping("/{id}")
    public Alert getAlertById(@PathVariable Long id) {
        return alertService.getAlertById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Alert", id));
    }

    @PostMapping
    public Alert createAlert(@RequestBody Alert alert) {
        return alertService.createAlert(alert);
    }

    // Status is case-insensitive; only ACTIVE -> RESOLVED is allowed (409 otherwise).
    @PutMapping("/{id}/status")
    public Alert updateStatus(@PathVariable Long id, @RequestParam String status) {
        return alertService.updateAlertStatus(id, status);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAlert(@PathVariable Long id) {
        alertService.deleteAlert(id);
        return ResponseEntity.noContent().build();
    }
}
