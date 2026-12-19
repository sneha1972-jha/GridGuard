package com.gridguard.backend.health;

import com.gridguard.backend.health.AssetHealthResponse.AlertSummary;
import com.gridguard.backend.health.AssetHealthResponse.Factor;
import com.gridguard.backend.health.AssetHealthResponse.History;
import com.gridguard.backend.health.AssetHealthResponse.LatestReading;
import com.gridguard.backend.health.AssetHealthResponse.Limits;
import com.gridguard.backend.health.AssetHealthResponse.MaintenanceSummary;
import com.gridguard.backend.health.AssetHealthResponse.MlSignal;
import com.gridguard.backend.health.AssetHealthResponse.Recommendation;
import com.gridguard.backend.health.AssetHealthResponse.Stats;
import com.gridguard.backend.model.Alert;
import com.gridguard.backend.model.Asset;
import com.gridguard.backend.model.Maintenance;
import com.gridguard.backend.model.Sensor;
import com.gridguard.backend.repository.AlertRepository;
import com.gridguard.backend.repository.AssetRepository;
import com.gridguard.backend.repository.MaintenanceRepository;
import com.gridguard.backend.repository.SensorRepository;
import com.gridguard.backend.service.AlertService;
import com.gridguard.backend.service.AlertThresholds;
import com.gridguard.backend.service.MaintenanceService;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.DoubleSummaryStatistics;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

import static com.gridguard.backend.health.HealthPolicy.*;

/**
 * Read-only asset health assessment (see {@link HealthPolicy} for the rules).
 * Nothing is stored: every call recomputes from readings, alerts and maintenance.
 */
@Service
@Transactional(readOnly = true)
public class AssetHealthService {

    private static final String ANOMALY = "ANOMALY";
    private static final String NOT_ANALYSED = "NOT_ANALYSED";

    private final AssetRepository assetRepository;
    private final SensorRepository sensorRepository;
    private final AlertRepository alertRepository;
    private final MaintenanceRepository maintenanceRepository;

    public AssetHealthService(AssetRepository assetRepository,
                              SensorRepository sensorRepository,
                              AlertRepository alertRepository,
                              MaintenanceRepository maintenanceRepository) {
        this.assetRepository = assetRepository;
        this.sensorRepository = sensorRepository;
        this.alertRepository = alertRepository;
        this.maintenanceRepository = maintenanceRepository;
    }

    public List<AssetHealthResponse> assessAll() {
        Map<Long, List<Alert>> alerts = activeAlertsByAsset();
        Map<Long, List<Maintenance>> maintenance = openMaintenanceByAsset();
        Instant now = Instant.now();
        return assetRepository.findAll(Sort.by("id")).stream()
                .map(asset -> assess(asset,
                        alerts.getOrDefault(asset.getId(), List.of()),
                        maintenance.getOrDefault(asset.getId(), List.of()),
                        now))
                .toList();
    }

    public Optional<AssetHealthResponse> assess(Long assetId) {
        return assetRepository.findById(assetId).map(asset -> assess(asset,
                activeAlertsByAsset().getOrDefault(assetId, List.of()),
                openMaintenanceByAsset().getOrDefault(assetId, List.of()),
                Instant.now()));
    }

    private Map<Long, List<Alert>> activeAlertsByAsset() {
        return alertRepository.findByStatus(AlertService.ACTIVE).stream()
                .filter(alert -> alert.getAsset() != null)
                .collect(Collectors.groupingBy(alert -> alert.getAsset().getId()));
    }

    private Map<Long, List<Maintenance>> openMaintenanceByAsset() {
        return maintenanceRepository.findByStatusIn(MaintenanceService.OPEN_STATUSES).stream()
                .filter(record -> record.getAsset() != null)
                .collect(Collectors.groupingBy(record -> record.getAsset().getId()));
    }

    private AssetHealthResponse assess(Asset asset, List<Alert> activeAlerts,
                                       List<Maintenance> openMaintenance, Instant now) {
        // Newest first; ids grow with every insert and older rows have no timestamp.
        List<Sensor> window = sensorRepository.findByAsset_IdOrderByIdDesc(
                asset.getId(), PageRequest.of(0, HISTORY_WINDOW));

        List<String> notes = new ArrayList<>();
        if (!"ACTIVE".equals(asset.getStatus())) {
            notes.add("Asset is marked " + asset.getStatus()
                    + "; the assessment still uses its stored readings.");
        }
        List<AlertSummary> alertSummaries = activeAlerts.stream()
                .sorted(Comparator.comparing(Alert::getId))
                .map(a -> new AlertSummary(a.getId(), a.getMessage(), a.getSeverity(), a.getCreatedAt()))
                .toList();
        List<MaintenanceSummary> maintenanceSummaries = openMaintenance.stream()
                .sorted(Comparator.comparing(Maintenance::getScheduledDate,
                        Comparator.nullsLast(Comparator.naturalOrder())))
                .map(m -> new MaintenanceSummary(m.getId(), m.getDescription(), m.getScheduledDate(), m.getStatus()))
                .toList();
        Limits limits = new Limits(AlertThresholds.TEMPERATURE_LIMIT, AlertThresholds.VIBRATION_LIMIT, PRESSURE_NOTE);

        if (window.isEmpty()) {
            return new AssetHealthResponse(asset.getId(), asset.getName(), asset.getType(), asset.getStatus(),
                    HealthStatus.NO_DATA, null, null,
                    "No sensor readings are stored for this asset, so no health assessment is possible.",
                    SCORE_NOTE, now, limits, null, List.of(),
                    new History(HISTORY_WINDOW, 0, MIN_READINGS_FOR_TREND, false, 0, null, null, null),
                    new MlSignal(NOT_ANALYSED, null, null, "No readings are stored for this asset.", false, ML_NOTE),
                    alertSummaries, maintenanceSummaries,
                    List.of(new Recommendation("CHECK_DATA_SOURCE",
                            "No readings have been received for this asset. "
                                    + "Check that its sensors are connected and reporting.")),
                    notes);
        }

        Sensor latest = window.get(0);
        List<Factor> factors = new ArrayList<>();

        if (latest.getTemperature() == null) {
            notes.add("Temperature was not recorded in the latest reading (#" + latest.getId()
                    + "); the temperature check was skipped.");
        } else if (AlertThresholds.temperatureBreached(latest.getTemperature())) {
            factors.add(new Factor("TEMPERATURE_ABOVE_LIMIT", "Temperature above alert limit",
                    TEMPERATURE_DEDUCTION, latest.getTemperature() + " °C > "
                    + AlertThresholds.TEMPERATURE_LIMIT + " °C in reading #" + latest.getId()));
        }
        if (latest.getVibration() == null) {
            notes.add("Vibration was not recorded in the latest reading (#" + latest.getId()
                    + "); the vibration check was skipped.");
        } else if (AlertThresholds.vibrationBreached(latest.getVibration())) {
            factors.add(new Factor("VIBRATION_ABOVE_LIMIT", "Vibration above alert limit",
                    VIBRATION_DEDUCTION, latest.getVibration() + " > "
                    + AlertThresholds.VIBRATION_LIMIT + " in reading #" + latest.getId()));
        }
        if (!activeAlerts.isEmpty()) {
            factors.add(new Factor("ACTIVE_ALERTS", "Unresolved alerts", ACTIVE_ALERT_DEDUCTION,
                    activeAlerts.size() + " active alert(s) not yet resolved"));
        }

        int breaching = (int) window.stream().filter(AssetHealthService::breachesALimit).count();
        boolean sufficient = window.size() >= MIN_READINGS_FOR_TREND;
        Factor trendFactor = null;
        if (sufficient) {
            int deduction = Math.round((float) RECENT_BREACH_MAX_DEDUCTION * breaching / window.size());
            if (deduction > 0) {
                trendFactor = new Factor("RECENT_BREACHES", "Recurring limit breaches", deduction,
                        breaching + " of the last " + window.size() + " readings exceeded an alert limit");
                factors.add(trendFactor);
            }
        } else {
            notes.add("Insufficient history for the trend factor: " + window.size()
                    + " reading(s) stored, at least " + MIN_READINGS_FOR_TREND + " needed.");
        }
        if (latest.getRecordedAt() == null) {
            notes.add("The latest reading has no recorded time (stored before timestamps were added), "
                    + "so its age is unknown.");
        }

        int score = Math.max(0, MAX_SCORE - factors.stream().mapToInt(Factor::deduction).sum());
        HealthStatus scoreStatus = statusForScore(score);
        boolean mlAnomaly = ANOMALY.equalsIgnoreCase(latest.getAiPrediction());
        boolean raised = mlAnomaly && scoreStatus == HealthStatus.HEALTHY;
        HealthStatus health = raised ? HealthStatus.WARNING : scoreStatus;

        String explanation = raised
                ? "Rule-based score " + score + " is in the HEALTHY band (" + HEALTHY_MIN_SCORE
                + " or more). The displayed status is WARNING because the ML model flagged the latest "
                + "reading (#" + latest.getId() + ") as an anomaly; the ML result does not change the score."
                : scoreExplanation(score, scoreStatus);

        MlSignal ml = mlSignal(latest, raised);
        History history = new History(HISTORY_WINDOW, window.size(), MIN_READINGS_FOR_TREND, sufficient,
                breaching, stats(window, Sensor::getTemperature), stats(window, Sensor::getVibration),
                stats(window, Sensor::getPressure));

        List<Recommendation> recommendations = recommendations(factors, trendFactor, ml, mlAnomaly,
                window.size(), sufficient, activeAlerts.size(), maintenanceSummaries);

        return new AssetHealthResponse(asset.getId(), asset.getName(), asset.getType(), asset.getStatus(),
                health, score, scoreStatus, explanation, SCORE_NOTE, now, limits,
                new LatestReading(latest.getId(), latest.getRecordedAt(),
                        latest.getTemperature(), latest.getVibration(), latest.getPressure()),
                List.copyOf(factors), history, ml, alertSummaries, maintenanceSummaries,
                recommendations, notes);
    }

    private static boolean breachesALimit(Sensor sensor) {
        return AlertThresholds.temperatureBreached(sensor.getTemperature())
                || AlertThresholds.vibrationBreached(sensor.getVibration());
    }

    private static String scoreExplanation(int score, HealthStatus status) {
        String band = switch (status) {
            case HEALTHY -> "HEALTHY band (" + HEALTHY_MIN_SCORE + " or more)";
            case WARNING -> "WARNING band (" + WARNING_MIN_SCORE + "-" + (HEALTHY_MIN_SCORE - 1) + ")";
            default -> "CRITICAL band (below " + WARNING_MIN_SCORE + ")";
        };
        return "Status follows the rule-based score: " + score + " is in the " + band + ".";
    }

    private static MlSignal mlSignal(Sensor latest, boolean raised) {
        if (latest.getAiPrediction() != null) {
            return new MlSignal(latest.getAiPrediction().toUpperCase(), latest.getAnomalyScore(),
                    latest.getId(), null, raised, ML_NOTE);
        }
        String reason = (latest.getTemperature() == null || latest.getVibration() == null
                || latest.getPressure() == null)
                ? "The latest reading is missing a value the model needs (temperature, vibration and pressure are all required)."
                : "No prediction was stored for the latest reading; the ML service may have been unavailable when it arrived.";
        return new MlSignal(NOT_ANALYSED, null, latest.getId(), reason, false, ML_NOTE);
    }

    private static Stats stats(List<Sensor> window, Function<Sensor, Double> value) {
        DoubleSummaryStatistics summary = window.stream().map(value).filter(Objects::nonNull)
                .mapToDouble(Double::doubleValue).summaryStatistics();
        if (summary.getCount() == 0) {
            return null;
        }
        return new Stats(summary.getMin(), summary.getMax(),
                Math.round(summary.getAverage() * 100) / 100.0, (int) summary.getCount());
    }

    private static List<Recommendation> recommendations(List<Factor> factors, Factor trendFactor, MlSignal ml,
                                                        boolean mlAnomaly, int readings, boolean sufficient,
                                                        int activeAlerts, List<MaintenanceSummary> maintenance) {
        String followUp = maintenance.isEmpty()
                ? "Consider scheduling an inspection."
                : "Open maintenance #" + maintenance.get(0).id() + " (" + maintenance.get(0).status()
                + ", scheduled " + maintenance.get(0).scheduledDate() + ") already exists for this asset.";

        List<Recommendation> result = new ArrayList<>();
        for (Factor factor : factors) {
            switch (factor.code()) {
                case "TEMPERATURE_ABOVE_LIMIT" -> result.add(new Recommendation("INSPECT_TEMPERATURE",
                        "The latest temperature is above the " + AlertThresholds.TEMPERATURE_LIMIT
                                + " °C alert limit. " + followUp));
                case "VIBRATION_ABOVE_LIMIT" -> result.add(new Recommendation("INSPECT_VIBRATION",
                        "The latest vibration is above the " + AlertThresholds.VIBRATION_LIMIT
                                + " alert limit. " + followUp));
                case "ACTIVE_ALERTS" -> result.add(new Recommendation("REVIEW_ALERTS",
                        "Review the " + activeAlerts + " active alert(s) and resolve them once the condition has been checked."));
                default -> { }
            }
        }
        if (trendFactor != null) {
            result.add(new Recommendation("RECURRING_CONDITION", trendFactor.detail()
                    + ", which suggests a recurring condition rather than a single spike."));
        }
        if (mlAnomaly) {
            result.add(new Recommendation("VERIFY_ML_ANOMALY",
                    "The ML model flagged the latest reading as unusual. Verify the readings before acting; "
                            + "the model was trained on synthetic data."));
        } else if (NOT_ANALYSED.equals(ml.prediction()) && ml.reason() != null
                && ml.reason().startsWith("The latest reading is missing")) {
            result.add(new Recommendation("COMPLETE_READINGS",
                    "The ML model could not assess the latest reading because a value was missing. "
                            + "Ensure temperature, vibration and pressure are all reported."));
        }
        if (!sufficient) {
            result.add(new Recommendation("COLLECT_MORE_DATA", "Only " + readings + " reading(s) are stored. At least "
                    + MIN_READINGS_FOR_TREND + " are needed to judge whether conditions are recurring."));
        }
        if (result.isEmpty()) {
            result.add(new Recommendation("NO_ACTION",
                    "No rule-based issues were found in the stored readings. Continue routine monitoring."));
        }
        return result;
    }
}
