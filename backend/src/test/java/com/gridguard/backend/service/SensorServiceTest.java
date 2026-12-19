package com.gridguard.backend.service;

import com.gridguard.backend.ai.AiPredictionRequest;
import com.gridguard.backend.ai.AiPredictionResponse;
import com.gridguard.backend.ai.AiPredictionService;
import com.gridguard.backend.ai.AiServiceException;
import com.gridguard.backend.exception.InvalidRequestException;
import com.gridguard.backend.exception.ResourceNotFoundException;
import com.gridguard.backend.model.Alert;
import com.gridguard.backend.model.Asset;
import com.gridguard.backend.model.Sensor;
import com.gridguard.backend.repository.AlertRepository;
import com.gridguard.backend.repository.AssetRepository;
import com.gridguard.backend.repository.SensorRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.support.TransactionOperations;
import org.springframework.web.client.ResourceAccessException;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit tests for {@link SensorService}: threshold alerts, AI analysis, duplicate
 * prevention and failure handling. Repositories and the ML client are mocked and
 * transactions run inline, so no database or FastAPI process is involved.
 * Real transaction/rollback behaviour is covered by SensorIngestionTransactionTest.
 */
@ExtendWith(MockitoExtension.class)
class SensorServiceTest {

    private static final String TEMP_PREFIX = "High temperature detected:";
    private static final String VIBRATION_PREFIX = "High vibration detected:";
    private static final String AI_PREFIX = "AI detected anomaly:";
    private static final long ASSET_ID = 2L;

    @Mock
    private SensorRepository sensorRepository;

    @Mock
    private AlertRepository alertRepository;

    @Mock
    private AssetRepository assetRepository;

    @Mock
    private AiPredictionService aiPredictionService;

    private SensorService sensorService;

    private Asset asset;

    @BeforeEach
    void setUp() {
        asset = new Asset("Transformer-03", "TRANSFORMER", "Substation-C", "ACTIVE");
        asset.setId(ASSET_ID);

        sensorService = new SensorService(sensorRepository, alertRepository, assetRepository,
                aiPredictionService, TransactionOperations.withoutTransaction());
        lenient().when(assetRepository.findById(ASSET_ID)).thenReturn(Optional.of(asset));

        // The repository returns the entity it was given, like JPA save() does.
        lenient().when(sensorRepository.save(any(Sensor.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        // By default no matching ACTIVE alert exists.
        lenient().when(alertRepository.existsByAsset_IdAndStatusAndMessageStartingWith(
                anyLong(), anyString(), anyString())).thenReturn(false);
    }

    private Sensor reading(Double temperature, Double vibration, Double pressure, Asset owner) {
        Sensor sensor = new Sensor();
        sensor.setTemperature(temperature);
        sensor.setVibration(vibration);
        sensor.setPressure(pressure);
        sensor.setAsset(owner);
        return sensor;
    }

    private void mlReturns(String prediction, double score) {
        when(aiPredictionService.predict(any(AiPredictionRequest.class)))
                .thenAnswer(invocation -> {
                    AiPredictionRequest request = invocation.getArgument(0);
                    return new AiPredictionResponse(request.temperature(), request.vibration(),
                            request.pressure(), prediction, score);
                });
    }

    private List<Alert> savedAlerts(int expectedCount) {
        ArgumentCaptor<Alert> captor = ArgumentCaptor.forClass(Alert.class);
        verify(alertRepository, times(expectedCount)).save(captor.capture());
        return captor.getAllValues();
    }

    @Nested
    @DisplayName("1. Saving a normal reading")
    class NormalReading {

        @Test
        @DisplayName("saves the reading with its values and returns it")
        void savesReading() {
            mlReturns("NORMAL", 0.1959);
            Sensor input = reading(55.0, 2.0, 100.0, asset);

            Sensor result = sensorService.addSensor(input);

            assertThat(result).isSameAs(input);
            assertThat(result.getTemperature()).isEqualTo(55.0);
            assertThat(result.getVibration()).isEqualTo(2.0);
            assertThat(result.getPressure()).isEqualTo(100.0);
            assertThat(result.getAsset()).isSameAs(asset);
            // Saved once on arrival, then again with the AI result attached.
            verify(sensorRepository, times(2)).save(input);
            verify(alertRepository, never()).save(any());
        }

        @Test
        @DisplayName("readings exactly at the limits (70 °C, vibration 3.0) raise no alert")
        void limitsAreExclusive() {
            mlReturns("NORMAL", 0.05);

            sensorService.addSensor(reading(70.0, 3.0, 100.0, asset));

            verify(alertRepository, never()).save(any());
        }

        @Test
        @DisplayName("a reading without an asset is rejected and nothing is saved")
        void readingWithoutAsset() {
            assertThatThrownBy(() -> sensorService.addSensor(reading(95.0, 6.0, 140.0, null)))
                    .isInstanceOf(InvalidRequestException.class)
                    .hasMessage("asset.id is required");

            verify(sensorRepository, never()).save(any());
            verify(aiPredictionService, never()).predict(any());
        }

        @Test
        @DisplayName("a reading for an unknown asset is rejected with 404 and nothing is saved")
        void readingForUnknownAsset() {
            Asset unknown = new Asset();
            unknown.setId(999L);
            when(assetRepository.findById(999L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> sensorService.addSensor(reading(55.0, 2.0, 100.0, unknown)))
                    .isInstanceOf(ResourceNotFoundException.class)
                    .hasMessage("Asset 999 not found");
            verify(sensorRepository, never()).save(any());
        }

        @Test
        @DisplayName("the stored asset replaces the {id}-only reference from the request")
        void assetIsResolved() {
            mlReturns("NORMAL", 0.1959);
            Asset reference = new Asset();
            reference.setId(ASSET_ID);

            Sensor result = sensorService.addSensor(reading(55.0, 2.0, 100.0, reference));

            assertThat(result.getAsset()).isSameAs(asset);
            assertThat(result.getAsset().getName()).isEqualTo("Transformer-03");
        }
    }

    @Nested
    @DisplayName("2. Temperature threshold")
    class TemperatureThreshold {

        @Test
        @DisplayName("above 70 °C raises a WARNING alert for the asset")
        void highTemperatureAlert() {
            mlReturns("NORMAL", 0.02);

            sensorService.addSensor(reading(75.5, 2.0, 100.0, asset));

            Alert alert = savedAlerts(1).get(0);
            assertThat(alert.getMessage()).isEqualTo("High temperature detected: 75.5°C");
            assertThat(alert.getSeverity()).isEqualTo("WARNING");
            assertThat(alert.getAsset()).isSameAs(asset);
            // status and createdAt are filled by Alert's @PrePersist, not by the service.
            assertThat(alert.getStatus()).isNull();
        }
    }

    @Nested
    @DisplayName("3. Vibration threshold")
    class VibrationThreshold {

        @Test
        @DisplayName("above 3.0 raises a WARNING alert for the asset")
        void highVibrationAlert() {
            mlReturns("NORMAL", 0.02);

            sensorService.addSensor(reading(55.0, 4.2, 100.0, asset));

            Alert alert = savedAlerts(1).get(0);
            assertThat(alert.getMessage()).isEqualTo("High vibration detected: 4.2");
            assertThat(alert.getSeverity()).isEqualTo("WARNING");
            assertThat(alert.getAsset()).isSameAs(asset);
        }

        @Test
        @DisplayName("high temperature and vibration together raise two separate alerts")
        void bothThresholds() {
            mlReturns("NORMAL", 0.01);

            sensorService.addSensor(reading(78.0, 4.5, 100.0, asset));

            assertThat(savedAlerts(2)).extracting(Alert::getMessage).containsExactly(
                    "High temperature detected: 78.0°C",
                    "High vibration detected: 4.5");
        }
    }

    @Nested
    @DisplayName("4. Missing ML inputs")
    class MissingInputs {

        @Test
        @DisplayName("missing pressure skips the AI call; thresholds still apply")
        void missingPressure() {
            Sensor result = sensorService.addSensor(reading(75.5, 2.5, null, asset));

            verify(aiPredictionService, never()).predict(any());
            assertThat(result.getAiPrediction()).isNull();
            assertThat(result.getAnomalyScore()).isNull();
            verify(sensorRepository, times(1)).save(result);
            assertThat(savedAlerts(1).get(0).getMessage())
                    .isEqualTo("High temperature detected: 75.5°C");
        }

        @Test
        @DisplayName("missing temperature or vibration also skips the AI call")
        void missingTemperatureOrVibration() {
            sensorService.addSensor(reading(null, 2.0, 100.0, asset));
            sensorService.addSensor(reading(55.0, null, 100.0, asset));

            verify(aiPredictionService, never()).predict(any());
            verify(alertRepository, never()).save(any());
        }
    }

    @Nested
    @DisplayName("5. ANOMALY prediction")
    class AnomalyPrediction {

        @Test
        @DisplayName("stores prediction and score, and raises an AI alert")
        void anomalyStoredAndAlerted() {
            mlReturns("ANOMALY", -0.0016);
            // Values below both thresholds, so the only alert is the AI one.
            Sensor result = sensorService.addSensor(reading(65.0, 2.5, 130.0, asset));

            ArgumentCaptor<AiPredictionRequest> request =
                    ArgumentCaptor.forClass(AiPredictionRequest.class);
            verify(aiPredictionService).predict(request.capture());
            assertThat(request.getValue()).isEqualTo(new AiPredictionRequest(65.0, 2.5, 130.0));

            assertThat(result.getAiPrediction()).isEqualTo("ANOMALY");
            assertThat(result.getAnomalyScore()).isEqualTo(-0.0016);

            Alert alert = savedAlerts(1).get(0);
            assertThat(alert.getMessage()).isEqualTo(
                    "AI detected anomaly: Temperature=65.0, Vibration=2.5, Pressure=130.0, "
                            + "Anomaly Score=-0.0016");
            assertThat(alert.getSeverity()).isEqualTo("WARNING");
            assertThat(alert.getAsset()).isSameAs(asset);
        }

        @Test
        @DisplayName("threshold alerts and the AI alert are all raised for one reading")
        void thresholdAndAiAlerts() {
            mlReturns("ANOMALY", -0.0016);

            sensorService.addSensor(reading(85.0, 4.5, 120.0, asset));

            assertThat(savedAlerts(3)).extracting(Alert::getMessage).containsExactly(
                    "High temperature detected: 85.0°C",
                    "High vibration detected: 4.5",
                    "AI detected anomaly: Temperature=85.0, Vibration=4.5, Pressure=120.0, "
                            + "Anomaly Score=-0.0016");
        }

        @Test
        @DisplayName("the prediction label is compared case-insensitively")
        void lowercaseAnomaly() {
            mlReturns("anomaly", -0.2);

            Sensor result = sensorService.addSensor(reading(60.0, 2.0, 100.0, asset));

            assertThat(result.getAiPrediction()).isEqualTo("anomaly");
            assertThat(savedAlerts(1).get(0).getMessage()).startsWith(AI_PREFIX);
        }
    }

    @Nested
    @DisplayName("6. NORMAL prediction")
    class NormalPrediction {

        @Test
        @DisplayName("stores prediction and score without any alert")
        void normalStoredWithoutAlert() {
            mlReturns("NORMAL", 0.1959);

            Sensor result = sensorService.addSensor(reading(55.0, 2.0, 100.0, asset));

            assertThat(result.getAiPrediction()).isEqualTo("NORMAL");
            assertThat(result.getAnomalyScore()).isEqualTo(0.1959);
            verify(alertRepository, never()).save(any());
            verify(alertRepository, never())
                    .existsByAsset_IdAndStatusAndMessageStartingWith(anyLong(), anyString(), eq(AI_PREFIX));
        }
    }

    @Nested
    @DisplayName("7. ML failures never fail the request")
    class MlUnavailable {

        @Test
        @DisplayName("a RestClientException is swallowed: reading kept, no prediction, no AI alert")
        void restClientExceptionHandled() {
            when(aiPredictionService.predict(any()))
                    .thenThrow(new ResourceAccessException("Connection refused"));

            Sensor result = sensorService.addSensor(reading(75.5, 2.0, 100.0, asset));

            assertThat(result.getAiPrediction()).isNull();
            assertThat(result.getAnomalyScore()).isNull();
            // Saved on arrival only; the second save (with prediction) never happens.
            verify(sensorRepository, times(1)).save(result);
            // The threshold alert raised before the AI call is still kept.
            assertThat(savedAlerts(1)).extracting(Alert::getMessage)
                    .containsExactly("High temperature detected: 75.5°C");
        }

        @Test
        @DisplayName("an AiServiceException (503/502 from the client) keeps the reading")
        void aiServiceExceptionHandled() {
            when(aiPredictionService.predict(any())).thenThrow(new AiServiceException(
                    HttpStatus.SERVICE_UNAVAILABLE, "AI service is unavailable or did not respond in time", null));

            Sensor result = sensorService.addSensor(reading(55.0, 2.0, 100.0, asset));

            assertThat(result.getAiPrediction()).isNull();
            verify(sensorRepository, times(1)).save(result);
        }

        @Test
        @DisplayName("an unexpected exception from the ML call is contained as well")
        void unexpectedExceptionContained() {
            when(aiPredictionService.predict(any())).thenThrow(new IllegalStateException("unexpected"));
            Sensor input = reading(55.0, 2.0, 100.0, asset);

            Sensor result = sensorService.addSensor(input);

            assertThat(result).isSameAs(input);
            assertThat(result.getAiPrediction()).isNull();
            verify(sensorRepository, times(1)).save(input);
        }

        @Test
        @DisplayName("a null ML response is treated as no prediction")
        void nullResponse() {
            when(aiPredictionService.predict(any())).thenReturn(null);

            Sensor result = sensorService.addSensor(reading(55.0, 2.0, 100.0, asset));

            assertThat(result.getAiPrediction()).isNull();
            verify(sensorRepository, times(1)).save(result);
        }

        @Test
        @DisplayName("if storing the AI result fails, the reading is returned without a prediction")
        void aiStoreFailure() {
            mlReturns("ANOMALY", -0.05);
            when(sensorRepository.save(any(Sensor.class)))
                    .thenAnswer(invocation -> invocation.getArgument(0))
                    .thenThrow(new IllegalStateException("database unavailable"));

            Sensor result = sensorService.addSensor(reading(55.0, 2.0, 100.0, asset));

            assertThat(result.getAiPrediction()).isNull();
            assertThat(result.getAnomalyScore()).isNull();
            verify(alertRepository, never()).save(any());
        }
    }

    @Nested
    @DisplayName("8. Duplicate active alert prevention")
    class DuplicatePrevention {

        @Test
        @DisplayName("checks for an ACTIVE alert by asset id and message prefix")
        void queriesWithExpectedArguments() {
            mlReturns("ANOMALY", -0.05);

            sensorService.addSensor(reading(85.0, 4.5, 120.0, asset));

            verify(alertRepository).existsByAsset_IdAndStatusAndMessageStartingWith(
                    ASSET_ID, "ACTIVE", TEMP_PREFIX);
            verify(alertRepository).existsByAsset_IdAndStatusAndMessageStartingWith(
                    ASSET_ID, "ACTIVE", VIBRATION_PREFIX);
            verify(alertRepository).existsByAsset_IdAndStatusAndMessageStartingWith(
                    ASSET_ID, "ACTIVE", AI_PREFIX);
        }

        @Test
        @DisplayName("an existing ACTIVE alert of the same kind suppresses only that kind")
        void suppressesOnlyMatchingKind() {
            mlReturns("ANOMALY", -0.05);
            when(alertRepository.existsByAsset_IdAndStatusAndMessageStartingWith(
                    ASSET_ID, "ACTIVE", TEMP_PREFIX)).thenReturn(true);

            sensorService.addSensor(reading(85.0, 4.5, 120.0, asset));

            assertThat(savedAlerts(2)).extracting(Alert::getMessage)
                    .allSatisfy(message -> assertThat(message).doesNotStartWith(TEMP_PREFIX))
                    .anySatisfy(message -> assertThat(message).startsWith(VIBRATION_PREFIX))
                    .anySatisfy(message -> assertThat(message).startsWith(AI_PREFIX));
        }

        @Test
        @DisplayName("all kinds active: the reading and prediction are saved, no new alerts")
        void allSuppressed() {
            mlReturns("ANOMALY", -0.05);
            when(alertRepository.existsByAsset_IdAndStatusAndMessageStartingWith(
                    anyLong(), anyString(), anyString())).thenReturn(true);

            Sensor result = sensorService.addSensor(reading(85.0, 4.5, 120.0, asset));

            assertThat(result.getAiPrediction()).isEqualTo("ANOMALY");
            verify(alertRepository, never()).save(any());
        }
    }
}
