
package com.gridguard.backend.service;

import com.gridguard.backend.ai.AiPredictionRequest;
import com.gridguard.backend.ai.AiPredictionResponse;
import com.gridguard.backend.ai.AiPredictionService;
import com.gridguard.backend.model.Sensor;
import com.gridguard.backend.model.Alert;
import com.gridguard.backend.repository.SensorRepository;
import com.gridguard.backend.repository.AlertRepository;

import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;

import java.util.List;
import java.util.Optional;
import java.util.logging.Logger;

@Service
public class SensorService {

    private static final Logger logger =
            Logger.getLogger(SensorService.class.getName());

    private final SensorRepository sensorRepository;
    private final AlertRepository alertRepository;
    private final AiPredictionService aiPredictionService;

    public SensorService(
            SensorRepository sensorRepository,
            AlertRepository alertRepository,
            AiPredictionService aiPredictionService) {

        this.sensorRepository = sensorRepository;
        this.alertRepository = alertRepository;
        this.aiPredictionService = aiPredictionService;
    }

    public List<Sensor> getAllSensors() {
        return sensorRepository.findAll();
    }

    public Optional<Sensor> getSensorById(Long id) {
        return sensorRepository.findById(id);
    }

    public Sensor addSensor(Sensor sensor) {

        // Save sensor record first
        Sensor savedSensor = sensorRepository.save(sensor);

        if (savedSensor.getAsset() != null) {

            Long assetId = savedSensor.getAsset().getId();

            // Temperature alert logic
            if (savedSensor.getTemperature() != null
                    && savedSensor.getTemperature() > 70) {

                String prefix = "High temperature detected:";

                boolean exists = alertRepository
                        .existsByAsset_IdAndStatusAndMessageStartingWith(
                                assetId, "ACTIVE", prefix);

                if (!exists) {
                    createAlert(
                            prefix + " " +
                            savedSensor.getTemperature() + "°C",
                            savedSensor
                    );
                }
            }

            // Vibration alert logic
            if (savedSensor.getVibration() != null
                    && savedSensor.getVibration() > 3.0) {

                String prefix = "High vibration detected:";

                boolean exists = alertRepository
                        .existsByAsset_IdAndStatusAndMessageStartingWith(
                                assetId, "ACTIVE", prefix);

                if (!exists) {
                    createAlert(
                            prefix + " " + savedSensor.getVibration(),
                            savedSensor
                    );
                }
            }

            // AI-based anomaly detection
            analyzeSensorWithAI(savedSensor);
        }

        return savedSensor;
    }

    private void analyzeSensorWithAI(Sensor sensor) {

        // All three readings are required by the ML model
        if (sensor.getTemperature() == null
                || sensor.getVibration() == null
                || sensor.getPressure() == null) {

            logger.info(
                    "AI analysis skipped: one or more sensor readings are missing."
            );
            return;
        }

        try {

            AiPredictionRequest request = new AiPredictionRequest(
                    sensor.getTemperature(),
                    sensor.getVibration(),
                    sensor.getPressure()
            );

            AiPredictionResponse response =
                    aiPredictionService.predict(request);

            // Save AI prediction and anomaly score
            sensor.setAiPrediction(response.prediction());
            sensor.setAnomalyScore(response.anomaly_score());

            sensorRepository.save(sensor);

            logger.info(
                    "AI prediction for sensor " + sensor.getId()
                    + ": " + response.prediction()
            );

            // Generate alert only when AI detects an anomaly
            if ("ANOMALY".equalsIgnoreCase(response.prediction())) {

                Long assetId = sensor.getAsset().getId();

                String prefix = "AI detected anomaly:";

                boolean exists = alertRepository
                        .existsByAsset_IdAndStatusAndMessageStartingWith(
                                assetId, "ACTIVE", prefix);

                if (!exists) {

                    String message = prefix
                            + " Temperature=" + sensor.getTemperature()
                            + ", Vibration=" + sensor.getVibration()
                            + ", Pressure=" + sensor.getPressure()
                            + ", Anomaly Score=" + response.anomaly_score();

                    createAlert(message, sensor);
                }
            }

        } catch (RestClientException ex) {

            logger.warning(
                    "AI service unavailable. Sensor was saved, "
                    + "but AI analysis could not be completed: "
                    + ex.getMessage()
            );
        }
    }

    private void createAlert(String message, Sensor sensor) {

        Alert alert = new Alert();
        alert.setMessage(message);
        alert.setSeverity("WARNING");
        alert.setAsset(sensor.getAsset());

        alertRepository.save(alert);
    }

    public void deleteSensor(Long id) {
        sensorRepository.deleteById(id);
    }
}

