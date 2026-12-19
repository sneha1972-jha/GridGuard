package com.gridguard.backend.dto;

/**
 * Accepted ranges for new sensor readings (provisional, agreed for Phase 4).
 * They apply to incoming requests only; stored readings are never re-checked.
 */
public final class SensorLimits {

    public static final String TEMPERATURE_MIN = "-50";
    public static final String TEMPERATURE_MAX = "200";
    public static final String TEMPERATURE_MESSAGE = "temperature must be between -50 and 200 °C";

    public static final String VIBRATION_MIN = "0";
    public static final String VIBRATION_MAX = "50";
    public static final String VIBRATION_MESSAGE = "vibration must be between 0 and 50";

    public static final String PRESSURE_MIN = "0";
    public static final String PRESSURE_MAX = "300";
    public static final String PRESSURE_MESSAGE = "pressure must be between 0 and 300";

    private SensorLimits() {
    }
}
