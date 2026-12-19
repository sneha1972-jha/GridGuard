package com.gridguard.backend.service;

import com.gridguard.backend.ai.AiPredictionRequest;
import com.gridguard.backend.ai.AiPredictionResponse;
import com.gridguard.backend.ai.AiPredictionService;
import com.gridguard.backend.ai.AiServiceException;
import com.gridguard.backend.model.Alert;
import com.gridguard.backend.model.Asset;
import com.gridguard.backend.model.Sensor;
import com.gridguard.backend.repository.AlertRepository;
import com.gridguard.backend.repository.AssetRepository;
import com.gridguard.backend.repository.SensorRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

/**
 * Real transactions against the in-memory test database (see
 * src/test/resources/application.properties). The ML client and the alert
 * repository are mocks so failures can be injected at each step.
 */
@SpringBootTest
class SensorIngestionTransactionTest {

    @Autowired
    private SensorService sensorService;

    @Autowired
    private SensorRepository sensorRepository;

    @Autowired
    private AssetRepository assetRepository;

    @MockitoBean
    private AlertRepository alertRepository;

    @MockitoBean
    private AiPredictionService aiPredictionService;

    private Asset asset;

    @BeforeEach
    void setUp() {
        asset = assetRepository.save(new Asset("Pump-TX", "PUMP", "Lab", "ACTIVE"));
    }

    @AfterEach
    void cleanUp() {
        sensorRepository.deleteAll();
        assetRepository.deleteAll();
    }

    private Sensor reading(double temperature, double vibration, double pressure) {
        Asset reference = new Asset();
        reference.setId(asset.getId());
        Sensor sensor = new Sensor();
        sensor.setTemperature(temperature);
        sensor.setVibration(vibration);
        sensor.setPressure(pressure);
        sensor.setAsset(reference);
        return sensor;
    }

    private void mlReturns(String prediction, double score) {
        when(aiPredictionService.predict(any(AiPredictionRequest.class))).thenAnswer(invocation -> {
            AiPredictionRequest request = invocation.getArgument(0);
            return new AiPredictionResponse(request.temperature(), request.vibration(),
                    request.pressure(), prediction, score);
        });
    }

    @Test
    @DisplayName("normal path: prediction stored, recordedAt unchanged by the AI update")
    void normalPath() {
        mlReturns("NORMAL", 0.1959);

        Sensor result = sensorService.addSensor(reading(55, 2, 100));

        Sensor stored = sensorRepository.findById(result.getId()).orElseThrow();
        assertThat(stored.getAiPrediction()).isEqualTo("NORMAL");
        assertThat(stored.getAnomalyScore()).isEqualTo(0.1959);
        assertThat(stored.getRecordedAt()).isEqualTo(result.getRecordedAt()).isNotNull();
        assertThat(result.getAsset().getName()).isEqualTo("Pump-TX");
    }

    @Test
    @DisplayName("if a threshold alert cannot be saved, the reading is rolled back too")
    void thresholdAlertFailureRollsBackReading() {
        when(alertRepository.save(any(Alert.class))).thenThrow(new IllegalStateException("alert table locked"));

        assertThatThrownBy(() -> sensorService.addSensor(reading(85, 2, 100)))
                .isInstanceOf(IllegalStateException.class);

        assertThat(sensorRepository.count()).isZero();
    }

    @Test
    @DisplayName("if the AI alert cannot be saved, the reading is kept without a prediction")
    void aiAlertFailureKeepsReading() {
        mlReturns("ANOMALY", -0.05);
        when(alertRepository.save(any(Alert.class))).thenThrow(new IllegalStateException("alert table locked"));

        Sensor result = sensorService.addSensor(reading(55, 2, 100));

        assertThat(result.getAiPrediction()).isNull();
        Sensor stored = sensorRepository.findById(result.getId()).orElseThrow();
        assertThat(stored.getAiPrediction()).isNull();
        assertThat(stored.getAnomalyScore()).isNull();
        assertThat(sensorRepository.count()).isEqualTo(1);
    }

    @Test
    @DisplayName("ML unavailable, unexpected ML error or null response: reading kept, no prediction")
    void mlFailuresKeepReading() {
        when(aiPredictionService.predict(any()))
                .thenThrow(new AiServiceException(HttpStatus.SERVICE_UNAVAILABLE, "down", null))
                .thenThrow(new IllegalStateException("unexpected"))
                .thenReturn(null);

        for (int i = 0; i < 3; i++) {
            Sensor result = sensorService.addSensor(reading(55, 2, 100));
            assertThat(result.getAiPrediction()).isNull();
            assertThat(sensorRepository.findById(result.getId()).orElseThrow().getAiPrediction()).isNull();
        }
        assertThat(sensorRepository.count()).isEqualTo(3);
    }
}
