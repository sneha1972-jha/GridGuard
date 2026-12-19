package com.gridguard.backend.service;

import com.gridguard.backend.ai.AiPredictionRequest;
import com.gridguard.backend.ai.AiPredictionResponse;
import com.gridguard.backend.ai.AiPredictionService;
import com.gridguard.backend.exception.InvalidRequestException;
import com.gridguard.backend.exception.ResourceNotFoundException;
import com.gridguard.backend.model.Alert;
import com.gridguard.backend.model.Asset;
import com.gridguard.backend.model.Sensor;
import com.gridguard.backend.repository.AlertRepository;
import com.gridguard.backend.repository.AssetRepository;
import com.gridguard.backend.repository.SensorRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionOperations;

import java.util.List;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;
import java.util.logging.Logger;

/**
 * Stores incoming readings, raises threshold alerts and attaches the AI result.
 *
 * <p>Two short transactions, with the ML call in between and outside both:
 * <ol>
 *   <li>the reading and its threshold alerts are saved together (all or nothing);</li>
 *   <li>the AI prediction and any AI alert are saved together. This step is
 *       best-effort: if the ML service or this transaction fails, the reading
 *       from step 1 is kept and returned without a prediction.</li>
 * </ol>
 * Alert checks for one asset are serialised in this JVM so two readings
 * arriving at the same moment cannot both create the same ACTIVE alert.
 */
@Service
public class SensorService {

    private static final Logger logger = Logger.getLogger(SensorService.class.getName());

    static final String TEMPERATURE_PREFIX = "High temperature detected:";
    static final String VIBRATION_PREFIX = "High vibration detected:";
    static final String AI_PREFIX = "AI detected anomaly:";

    private final SensorRepository sensorRepository;
    private final AlertRepository alertRepository;
    private final AssetRepository assetRepository;
    private final AiPredictionService aiPredictionService;
    private final TransactionOperations transactions;
    private final ConcurrentMap<Long, Object> assetLocks = new ConcurrentHashMap<>();

    public SensorService(
            SensorRepository sensorRepository,
            AlertRepository alertRepository,
            AssetRepository assetRepository,
            AiPredictionService aiPredictionService,
            TransactionOperations transactions) {

        this.sensorRepository = sensorRepository;
        this.alertRepository = alertRepository;
        this.assetRepository = assetRepository;
        this.aiPredictionService = aiPredictionService;
        this.transactions = transactions;
    }

    public List<Sensor> getAllSensors() {
        return sensorRepository.findAll();
    }

    public Optional<Sensor> getSensorById(Long id) {
        return sensorRepository.findById(id);
    }

    public Sensor addSensor(Sensor sensor) {
        Asset asset = resolveAsset(sensor.getAsset());
        sensor.setAsset(asset);

        Sensor savedSensor;
        synchronized (lockFor(asset.getId())) {
            savedSensor = transactions.execute(status -> {
                Sensor saved = sensorRepository.save(sensor);
                raiseThresholdAlerts(saved);
                return saved;
            });
        }

        analyzeSensorWithAI(savedSensor);
        return savedSensor;
    }

    private Asset resolveAsset(Asset reference) {
        if (reference == null || reference.getId() == null) {
            throw new InvalidRequestException("asset.id is required");
        }
        return assetRepository.findById(reference.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Asset", reference.getId()));
    }

    private void raiseThresholdAlerts(Sensor sensor) {
        Long assetId = sensor.getAsset().getId();

        if (sensor.getTemperature() != null && sensor.getTemperature() > 70) {
            createAlertUnlessActive(assetId, TEMPERATURE_PREFIX,
                    TEMPERATURE_PREFIX + " " + sensor.getTemperature() + "°C", sensor);
        }
        if (sensor.getVibration() != null && sensor.getVibration() > 3.0) {
            createAlertUnlessActive(assetId, VIBRATION_PREFIX,
                    VIBRATION_PREFIX + " " + sensor.getVibration(), sensor);
        }
    }

    private void analyzeSensorWithAI(Sensor sensor) {

        // All three readings are required by the ML model
        if (sensor.getTemperature() == null
                || sensor.getVibration() == null
                || sensor.getPressure() == null) {
            logger.info("AI analysis skipped: one or more sensor readings are missing.");
            return;
        }

        AiPredictionResponse response;
        try {
            response = aiPredictionService.predict(new AiPredictionRequest(
                    sensor.getTemperature(), sensor.getVibration(), sensor.getPressure()));
        } catch (RuntimeException ex) {
            logger.warning("AI analysis unavailable for sensor " + sensor.getId()
                    + "; the reading was saved without a prediction: " + ex.getMessage());
            return;
        }
        if (response == null || response.prediction() == null) {
            logger.warning("AI service returned no prediction for sensor " + sensor.getId());
            return;
        }

        try {
            synchronized (lockFor(sensor.getAsset().getId())) {
                transactions.executeWithoutResult(status -> {
                    sensor.setAiPrediction(response.prediction());
                    sensor.setAnomalyScore(response.anomaly_score());
                    sensorRepository.save(sensor);

                    // Generate alert only when AI detects an anomaly
                    if ("ANOMALY".equalsIgnoreCase(response.prediction())) {
                        createAlertUnlessActive(sensor.getAsset().getId(), AI_PREFIX,
                                AI_PREFIX
                                        + " Temperature=" + sensor.getTemperature()
                                        + ", Vibration=" + sensor.getVibration()
                                        + ", Pressure=" + sensor.getPressure()
                                        + ", Anomaly Score=" + response.anomaly_score(),
                                sensor);
                    }
                });
            }
            logger.info("AI prediction for sensor " + sensor.getId() + ": " + response.prediction());
        } catch (RuntimeException ex) {
            // The AI transaction was rolled back; report the reading as stored.
            sensor.setAiPrediction(null);
            sensor.setAnomalyScore(null);
            logger.warning("Could not store the AI result for sensor " + sensor.getId()
                    + "; the reading was kept without a prediction: " + ex.getMessage());
        }
    }

    private void createAlertUnlessActive(Long assetId, String prefix, String message, Sensor sensor) {
        boolean exists = alertRepository.existsByAsset_IdAndStatusAndMessageStartingWith(
                assetId, AlertService.ACTIVE, prefix);
        if (!exists) {
            Alert alert = new Alert();
            alert.setMessage(message);
            alert.setSeverity("WARNING");
            alert.setAsset(sensor.getAsset());
            alertRepository.save(alert);
        }
    }

    private Object lockFor(Long assetId) {
        return assetLocks.computeIfAbsent(assetId, id -> new Object());
    }

    public void deleteSensor(Long id) {
        if (!sensorRepository.existsById(id)) {
            throw new ResourceNotFoundException("Sensor reading", id);
        }
        sensorRepository.deleteById(id);
    }
}
