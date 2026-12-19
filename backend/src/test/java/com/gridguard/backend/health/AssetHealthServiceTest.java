package com.gridguard.backend.health;

import com.gridguard.backend.model.Alert;
import com.gridguard.backend.model.Asset;
import com.gridguard.backend.model.Maintenance;
import com.gridguard.backend.model.Sensor;
import com.gridguard.backend.repository.AlertRepository;
import com.gridguard.backend.repository.AssetRepository;
import com.gridguard.backend.repository.MaintenanceRepository;
import com.gridguard.backend.repository.SensorRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

/** Pure unit tests of the approved health heuristic; repositories are Mockito mocks. */
class AssetHealthServiceTest {

    private AssetRepository assetRepository;
    private SensorRepository sensorRepository;
    private AlertRepository alertRepository;
    private MaintenanceRepository maintenanceRepository;
    private AssetHealthService service;
    private Asset asset;
    private long nextSensorId;

    @BeforeEach
    void setUp() {
        assetRepository = mock(AssetRepository.class);
        sensorRepository = mock(SensorRepository.class);
        alertRepository = mock(AlertRepository.class);
        maintenanceRepository = mock(MaintenanceRepository.class);
        service = new AssetHealthService(assetRepository, sensorRepository, alertRepository, maintenanceRepository);
        asset = asset(9L, "ACTIVE");
        nextSensorId = 100;
        when(assetRepository.findById(9L)).thenReturn(Optional.of(asset));
        when(alertRepository.findByStatus("ACTIVE")).thenReturn(List.of());
        when(maintenanceRepository.findByStatusIn(anyList())).thenReturn(List.of());
    }

    private static Asset asset(Long id, String status) {
        Asset a = new Asset("Asset-" + id, "TRANSFORMER", "Site", status);
        a.setId(id);
        return a;
    }

    private Sensor reading(Double temperature, Double vibration, Double pressure, String prediction, Double score) {
        Sensor s = new Sensor();
        ReflectionTestUtils.setField(s, "id", nextSensorId++);
        s.setTemperature(temperature);
        s.setVibration(vibration);
        s.setPressure(pressure);
        s.setAiPrediction(prediction);
        s.setAnomalyScore(score);
        s.setAsset(asset);
        return s;
    }

    private Sensor normal() {
        return reading(55.0, 2.0, 100.0, "NORMAL", 0.1959);
    }

    /** Readings are given oldest first, like they arrived; the repository returns newest first. */
    private void stored(Sensor... oldestFirst) {
        List<Sensor> newestFirst = new ArrayList<>(List.of(oldestFirst));
        java.util.Collections.reverse(newestFirst);
        when(sensorRepository.findByAsset_IdOrderByIdDesc(eq(9L), any(Pageable.class))).thenReturn(newestFirst);
    }

    private Alert activeAlert(long id, Asset target) {
        Alert alert = new Alert();
        ReflectionTestUtils.setField(alert, "id", id);
        alert.setMessage("High temperature detected");
        alert.setSeverity("WARNING");
        alert.setStatus("ACTIVE");
        alert.setAsset(target);
        return alert;
    }

    private AssetHealthResponse assess() {
        return service.assess(9L).orElseThrow();
    }

    private static List<String> codes(AssetHealthResponse r) {
        return r.factors().stream().map(AssetHealthResponse.Factor::code).toList();
    }

    private static List<String> recommendationCodes(AssetHealthResponse r) {
        return r.recommendations().stream().map(AssetHealthResponse.Recommendation::code).toList();
    }

    @Test
    @DisplayName("an asset with no readings is NO_DATA with no score")
    void noReadings() {
        stored();

        AssetHealthResponse r = assess();

        assertThat(r.health()).isEqualTo(HealthStatus.NO_DATA);
        assertThat(r.score()).isNull();
        assertThat(r.scoreStatus()).isNull();
        assertThat(r.latestReading()).isNull();
        assertThat(r.factors()).isEmpty();
        assertThat(r.history().readingsConsidered()).isZero();
        assertThat(r.ml().prediction()).isEqualTo("NOT_ANALYSED");
        assertThat(recommendationCodes(r)).containsExactly("CHECK_DATA_SOURCE");
        assertThat(r.scoreNote()).contains("not an industrial");
    }

    @Test
    @DisplayName("normal readings with no alerts score 100 and are HEALTHY")
    void healthy() {
        stored(normal(), normal(), normal());

        AssetHealthResponse r = assess();

        assertThat(r.score()).isEqualTo(100);
        assertThat(r.health()).isEqualTo(HealthStatus.HEALTHY);
        assertThat(r.scoreStatus()).isEqualTo(HealthStatus.HEALTHY);
        assertThat(r.factors()).isEmpty();
        assertThat(r.ml().raisedStatus()).isFalse();
        assertThat(r.history().sufficientForTrend()).isTrue();
        assertThat(r.history().temperature().avg()).isEqualTo(55.0);
        assertThat(recommendationCodes(r)).containsExactly("NO_ACTION");
        assertThat(r.statusExplanation()).contains("follows the rule-based score");
    }

    @Test
    @DisplayName("an ML anomaly raises HEALTHY to WARNING without changing the score")
    void mlRaisesHealthyToWarning() {
        stored(normal(), normal(), reading(60.0, 2.5, 110.0, "ANOMALY", -0.01));

        AssetHealthResponse r = assess();

        assertThat(r.score()).isEqualTo(100);
        assertThat(r.scoreStatus()).isEqualTo(HealthStatus.HEALTHY);
        assertThat(r.health()).isEqualTo(HealthStatus.WARNING);
        assertThat(r.ml().raisedStatus()).isTrue();
        assertThat(r.ml().prediction()).isEqualTo("ANOMALY");
        assertThat(r.ml().note()).contains("synthetic data");
        assertThat(r.statusExplanation()).contains("HEALTHY band").contains("ML model").contains("does not change the score");
        assertThat(recommendationCodes(r)).contains("VERIFY_ML_ANOMALY");
    }

    @Test
    @DisplayName("an ML anomaly never changes a WARNING or CRITICAL score status")
    void mlDoesNotEscalateFurther() {
        Alert alert = activeAlert(1, asset);
        when(alertRepository.findByStatus("ACTIVE")).thenReturn(List.of(alert));
        stored(normal(), normal(), reading(75.0, 2.0, 100.0, "ANOMALY", -0.01));

        AssetHealthResponse r = assess();

        // 100 - 30 (temperature) - 15 (alert) - round(25 * 1/3) = 47 -> CRITICAL
        assertThat(r.score()).isEqualTo(47);
        assertThat(r.health()).isEqualTo(HealthStatus.CRITICAL);
        assertThat(r.scoreStatus()).isEqualTo(HealthStatus.CRITICAL);
        assertThat(r.ml().raisedStatus()).isFalse();
    }

    @Test
    @DisplayName("one temperature breach with its alert and short history is WARNING (55)")
    void singleBreachShortHistory() {
        when(alertRepository.findByStatus("ACTIVE")).thenReturn(List.of(activeAlert(1, asset)));
        stored(reading(72.0, 2.0, 100.0, "NORMAL", 0.05));

        AssetHealthResponse r = assess();

        assertThat(codes(r)).containsExactly("TEMPERATURE_ABOVE_LIMIT", "ACTIVE_ALERTS");
        assertThat(r.score()).isEqualTo(55);
        assertThat(r.health()).isEqualTo(HealthStatus.WARNING);
        assertThat(r.history().sufficientForTrend()).isFalse();
        assertThat(r.notes()).anyMatch(n -> n.contains("Insufficient history"));
        assertThat(recommendationCodes(r)).contains("INSPECT_TEMPERATURE", "REVIEW_ALERTS", "COLLECT_MORE_DATA");
        assertThat(r.activeAlerts()).hasSize(1);
    }

    @Test
    @DisplayName("persistent breaches on both limits with an alert score 0 and are CRITICAL")
    void everythingBreached() {
        when(alertRepository.findByStatus("ACTIVE")).thenReturn(List.of(activeAlert(1, asset), activeAlert(2, asset)));
        Sensor[] readings = new Sensor[10];
        for (int i = 0; i < 10; i++) {
            readings[i] = reading(85.0, 4.5, 120.0, "ANOMALY", -0.0016);
        }
        stored(readings);

        AssetHealthResponse r = assess();

        assertThat(codes(r)).containsExactly(
                "TEMPERATURE_ABOVE_LIMIT", "VIBRATION_ABOVE_LIMIT", "ACTIVE_ALERTS", "RECENT_BREACHES");
        // The active-alert deduction is flat: two alerts still deduct 15.
        assertThat(r.factors()).extracting(AssetHealthResponse.Factor::deduction).containsExactly(30, 30, 15, 25);
        assertThat(r.score()).isZero();
        assertThat(r.health()).isEqualTo(HealthStatus.CRITICAL);
        assertThat(r.history().breachingReadings()).isEqualTo(10);
        assertThat(recommendationCodes(r)).contains("RECURRING_CONDITION");
    }

    @Test
    @DisplayName("values exactly at the alert limits are not breaches")
    void boundaryValues() {
        stored(reading(70.0, 3.0, 100.0, "NORMAL", 0.1), reading(70.0, 3.0, 100.0, "NORMAL", 0.1),
                reading(70.0, 3.0, 100.0, "NORMAL", 0.1));

        AssetHealthResponse r = assess();

        assertThat(r.factors()).isEmpty();
        assertThat(r.score()).isEqualTo(100);
    }

    @Test
    @DisplayName("past breaches alone deduct the trend share (2 of 4 -> 13) while the latest reading is fine")
    void trendOnly() {
        stored(reading(80.0, 2.0, 100.0, "NORMAL", 0.1), reading(60.0, 3.5, 100.0, "NORMAL", 0.1),
                normal(), normal());

        AssetHealthResponse r = assess();

        assertThat(codes(r)).containsExactly("RECENT_BREACHES");
        assertThat(r.factors().get(0).deduction()).isEqualTo(13);
        assertThat(r.score()).isEqualTo(87);
        assertThat(r.health()).isEqualTo(HealthStatus.HEALTHY);
    }

    @Test
    @DisplayName("missing values are skipped, noted and leave the ML result NOT_ANALYSED")
    void missingValues() {
        stored(reading(null, 2.0, null, null, null));

        AssetHealthResponse r = assess();

        assertThat(r.factors()).isEmpty();
        assertThat(r.score()).isEqualTo(100);
        assertThat(r.notes()).anyMatch(n -> n.contains("Temperature was not recorded"));
        assertThat(r.notes()).anyMatch(n -> n.contains("no recorded time"));
        assertThat(r.ml().prediction()).isEqualTo("NOT_ANALYSED");
        assertThat(r.ml().reason()).contains("missing a value");
        assertThat(r.history().pressure()).isNull();
        assertThat(recommendationCodes(r)).contains("COMPLETE_READINGS", "COLLECT_MORE_DATA");
    }

    @Test
    @DisplayName("a complete reading without a stored prediction says the ML service may have been unavailable")
    void completeReadingWithoutPrediction() {
        Sensor s = reading(55.0, 2.0, 100.0, null, null);
        ReflectionTestUtils.setField(s, "recordedAt", Instant.parse("2026-12-01T10:00:00Z"));
        stored(s);

        AssetHealthResponse r = assess();

        assertThat(r.ml().reason()).contains("unavailable");
        assertThat(r.latestReading().recordedAt()).isEqualTo(Instant.parse("2026-12-01T10:00:00Z"));
        assertThat(r.notes()).noneMatch(n -> n.contains("no recorded time"));
    }

    @Test
    @DisplayName("open maintenance is referenced instead of suggesting new work")
    void openMaintenanceReferenced() {
        Maintenance m = new Maintenance();
        ReflectionTestUtils.setField(m, "id", 35L);
        m.setDescription("Inspect cooling");
        m.setScheduledDate(LocalDate.of(2026, 12, 30));
        m.setStatus("PENDING");
        m.setAsset(asset);
        when(maintenanceRepository.findByStatusIn(anyList())).thenReturn(List.of(m));
        stored(reading(72.0, 2.0, 100.0, "NORMAL", 0.1));

        AssetHealthResponse r = assess();

        assertThat(r.openMaintenance()).extracting(AssetHealthResponse.MaintenanceSummary::id).containsExactly(35L);
        assertThat(r.recommendations().get(0).text()).contains("Open maintenance #35").doesNotContain("Consider scheduling");
    }

    @Test
    @DisplayName("non-ACTIVE assets are still assessed and labelled")
    void inactiveAssetLabelled() {
        asset.setStatus("MAINTENANCE");
        stored(normal(), normal(), normal());

        AssetHealthResponse r = assess();

        assertThat(r.assetStatus()).isEqualTo("MAINTENANCE");
        assertThat(r.health()).isEqualTo(HealthStatus.HEALTHY);
        assertThat(r.notes()).anyMatch(n -> n.contains("marked MAINTENANCE"));
    }

    @Test
    @DisplayName("an unknown asset returns empty and reads nothing else")
    void unknownAsset() {
        when(assetRepository.findById(404L)).thenReturn(Optional.empty());

        assertThat(service.assess(404L)).isEmpty();
        verify(sensorRepository, never()).findByAsset_IdOrderByIdDesc(any(), any());
    }

    @Test
    @DisplayName("assessAll groups alerts by asset and ignores alerts without an asset")
    void assessAllGroupsAlerts() {
        Asset other = asset(10L, "ACTIVE");
        when(assetRepository.findAll(any(Sort.class))).thenReturn(List.of(asset, other));
        when(alertRepository.findByStatus("ACTIVE")).thenReturn(List.of(activeAlert(1, other), activeAlert(2, null)));
        stored(normal(), normal(), normal());
        when(sensorRepository.findByAsset_IdOrderByIdDesc(eq(10L), any(Pageable.class))).thenReturn(List.of());

        List<AssetHealthResponse> all = service.assessAll();

        assertThat(all).extracting(AssetHealthResponse::assetId).containsExactly(9L, 10L);
        assertThat(all.get(0).activeAlerts()).isEmpty();
        assertThat(all.get(0).health()).isEqualTo(HealthStatus.HEALTHY);
        assertThat(all.get(1).health()).isEqualTo(HealthStatus.NO_DATA);
        assertThat(all.get(1).activeAlerts()).extracting(AssetHealthResponse.AlertSummary::id).containsExactly(1L);
        verify(alertRepository).findByStatus("ACTIVE");
        verifyNoMoreInteractions(alertRepository);
    }
}
