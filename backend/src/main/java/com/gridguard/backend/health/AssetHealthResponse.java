package com.gridguard.backend.health;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Health assessment of one asset. {@code health} is the displayed status;
 * {@code scoreStatus} is the band the rule-based score alone falls in. They
 * differ only when the ML signal raised HEALTHY to WARNING, which
 * {@code statusExplanation} and {@code ml.raisedStatus} state explicitly.
 */
public record AssetHealthResponse(
        Long assetId,
        String assetName,
        String assetType,
        String assetStatus,
        HealthStatus health,
        Integer score,
        HealthStatus scoreStatus,
        String statusExplanation,
        String scoreNote,
        Instant assessedAt,
        Limits limits,
        LatestReading latestReading,
        List<Factor> factors,
        History history,
        MlSignal ml,
        List<AlertSummary> activeAlerts,
        List<MaintenanceSummary> openMaintenance,
        List<Recommendation> recommendations,
        List<String> notes) {

    public record Limits(double temperatureMax, double vibrationMax, String pressureNote) {
    }

    /** recordedAt is null for readings stored before timestamps were added. */
    public record LatestReading(Long id, Instant recordedAt,
                                Double temperature, Double vibration, Double pressure) {
    }

    /** One score deduction and the evidence for it. */
    public record Factor(String code, String label, int deduction, String detail) {
    }

    public record Stats(double min, double max, double avg, int count) {
    }

    public record History(int window, int readingsConsidered, int minimumForTrend,
                          boolean sufficientForTrend, int breachingReadings,
                          Stats temperature, Stats vibration, Stats pressure) {
    }

    /** prediction: ANOMALY, NORMAL or NOT_ANALYSED (reason says why). */
    public record MlSignal(String prediction, Double anomalyScore, Long readingId,
                           String reason, boolean raisedStatus, String note) {
    }

    public record AlertSummary(Long id, String message, String severity, LocalDateTime createdAt) {
    }

    public record MaintenanceSummary(Long id, String description, LocalDate scheduledDate, String status) {
    }

    /** Generic, advisory guidance derived from the factors above. */
    public record Recommendation(String code, String text) {
    }
}
