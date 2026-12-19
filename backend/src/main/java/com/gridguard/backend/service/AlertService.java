package com.gridguard.backend.service;

import com.gridguard.backend.exception.ConflictException;
import com.gridguard.backend.exception.InvalidRequestException;
import com.gridguard.backend.exception.ResourceNotFoundException;
import com.gridguard.backend.exception.StatusValues;
import com.gridguard.backend.model.Alert;
import com.gridguard.backend.model.Asset;
import com.gridguard.backend.repository.AlertRepository;
import com.gridguard.backend.repository.AssetRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
public class AlertService {

    public static final String ACTIVE = "ACTIVE";
    public static final String RESOLVED = "RESOLVED";
    public static final List<String> STATUSES = List.of(ACTIVE, RESOLVED);
    static final String DEFAULT_SEVERITY = "WARNING";

    private final AlertRepository alertRepository;
    private final AssetRepository assetRepository;

    public AlertService(AlertRepository alertRepository, AssetRepository assetRepository) {
        this.alertRepository = alertRepository;
        this.assetRepository = assetRepository;
    }

    public List<Alert> getAllAlerts() {
        return alertRepository.findAll();
    }

    public List<Alert> getActiveAlerts() {
        return alertRepository.findByStatus(ACTIVE);
    }

    public Optional<Alert> getAlertById(Long id) {
        return alertRepository.findById(id);
    }

    public Alert createAlert(Alert alert) {
        if (alert.getMessage() == null || alert.getMessage().isBlank()) {
            throw new InvalidRequestException("message is required");
        }
        alert.setStatus(alert.getStatus() == null
                ? ACTIVE : StatusValues.normalize(alert.getStatus(), STATUSES));
        alert.setSeverity(alert.getSeverity() == null || alert.getSeverity().isBlank()
                ? DEFAULT_SEVERITY : alert.getSeverity().trim().toUpperCase(Locale.ROOT));
        if (alert.getAsset() != null) {
            alert.setAsset(resolveAsset(alert.getAsset()));
        }
        return alertRepository.save(alert);
    }

    /** Only ACTIVE to RESOLVED is allowed; repeating the current status is a no-op. */
    public Alert updateAlertStatus(Long id, String requestedStatus) {
        String status = StatusValues.normalize(requestedStatus, STATUSES);
        Alert alert = alertRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Alert", id));

        if (status.equals(alert.getStatus())) {
            return alert;
        }
        if (!(ACTIVE.equals(alert.getStatus()) && RESOLVED.equals(status))) {
            throw new ConflictException("Alert " + id + " is " + alert.getStatus()
                    + " and cannot be changed to " + status
                    + "; only ACTIVE to RESOLVED is allowed");
        }
        alert.setStatus(status);
        return alertRepository.save(alert);
    }

    public void deleteAlert(Long id) {
        if (!alertRepository.existsById(id)) {
            throw new ResourceNotFoundException("Alert", id);
        }
        alertRepository.deleteById(id);
    }

    private Asset resolveAsset(Asset reference) {
        if (reference.getId() == null) {
            throw new InvalidRequestException("asset.id is required when an asset is given");
        }
        return assetRepository.findById(reference.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Asset", reference.getId()));
    }
}
