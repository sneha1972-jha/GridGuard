
package com.gridguard.backend.service;

import com.gridguard.backend.model.Alert;
import com.gridguard.backend.repository.AlertRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class AlertService {

    private final AlertRepository alertRepository;

    public AlertService(AlertRepository alertRepository) {
        this.alertRepository = alertRepository;
    }

    public List<Alert> getAllAlerts() {
        return alertRepository.findAll();
    }

    public List<Alert> getActiveAlerts() {
        return alertRepository.findByStatus("ACTIVE");
    }

    public Optional<Alert> getAlertById(Long id) {
        return alertRepository.findById(id);
    }

    public Alert createAlert(Alert alert) {
        return alertRepository.save(alert);
    }

    public Optional<Alert> updateAlertStatus(Long id, String status) {
        return alertRepository.findById(id).map(alert -> {
            alert.setStatus(status);
            return alertRepository.save(alert);
        });
    }

    public void deleteAlert(Long id) {
        alertRepository.deleteById(id);
    }
}
