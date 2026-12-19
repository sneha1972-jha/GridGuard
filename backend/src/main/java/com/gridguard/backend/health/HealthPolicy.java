package com.gridguard.backend.health;

/**
 * The approved Phase 6 health heuristic in one place.
 *
 * <p>Score = 100 minus deductions, each tied to an existing GridGuard rule:
 * latest temperature over its alert limit (30), latest vibration over its
 * alert limit (30), at least one ACTIVE alert (15), and the share of the last
 * 10 readings that breached a limit (up to 25, only with 3+ readings).
 * Bands: 85+ HEALTHY, 50-84 WARNING, below 50 CRITICAL.
 *
 * <p>The weights and bands are a transparent heuristic, not an industrial
 * standard. Pressure and reading age are shown but never scored, because no
 * validated pressure limit or freshness limit exists. The ML prediction is not
 * part of the score; it may only raise HEALTHY to WARNING.
 */
public final class HealthPolicy {

    public static final int MAX_SCORE = 100;
    public static final int TEMPERATURE_DEDUCTION = 30;
    public static final int VIBRATION_DEDUCTION = 30;
    public static final int ACTIVE_ALERT_DEDUCTION = 15;
    public static final int RECENT_BREACH_MAX_DEDUCTION = 25;

    public static final int HISTORY_WINDOW = 10;
    public static final int MIN_READINGS_FOR_TREND = 3;

    public static final int HEALTHY_MIN_SCORE = 85;
    public static final int WARNING_MIN_SCORE = 50;

    public static final String SCORE_NOTE =
            "Heuristic rule-based index (0-100) built from GridGuard's existing alert limits. "
                    + "It is not an industrial or engineering standard.";
    public static final String ML_NOTE =
            "Isolation Forest trained on synthetic data; not validated on real equipment. "
                    + "Shown separately and never part of the score.";
    public static final String PRESSURE_NOTE =
            "Pressure is displayed only: no validated pressure limit exists.";

    private HealthPolicy() {
    }

    public static HealthStatus statusForScore(int score) {
        if (score >= HEALTHY_MIN_SCORE) {
            return HealthStatus.HEALTHY;
        }
        return score >= WARNING_MIN_SCORE ? HealthStatus.WARNING : HealthStatus.CRITICAL;
    }
}
