package com.gridguard.backend.service;

/**
 * The alert limits GridGuard applies to incoming readings. They are the only
 * health thresholds in the system and are shared by alert creation
 * (SensorService) and the asset health assessment. A value equal to a limit
 * is not a breach.
 */
public final class AlertThresholds {

    public static final double TEMPERATURE_LIMIT = 70.0;
    public static final double VIBRATION_LIMIT = 3.0;

    private AlertThresholds() {
    }

    public static boolean temperatureBreached(Double temperature) {
        return temperature != null && temperature > TEMPERATURE_LIMIT;
    }

    public static boolean vibrationBreached(Double vibration) {
        return vibration != null && vibration > VIBRATION_LIMIT;
    }
}
