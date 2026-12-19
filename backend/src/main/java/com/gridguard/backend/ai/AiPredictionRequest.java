package com.gridguard.backend.ai;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import static com.gridguard.backend.dto.SensorLimits.*;

/** Body of POST /api/ai/predict and of the call to the ML service; same limits as readings. */
public record AiPredictionRequest(
        @NotNull(message = "temperature is required")
        @DecimalMin(value = TEMPERATURE_MIN, message = TEMPERATURE_MESSAGE)
        @DecimalMax(value = TEMPERATURE_MAX, message = TEMPERATURE_MESSAGE)
        Double temperature,

        @NotNull(message = "vibration is required")
        @DecimalMin(value = VIBRATION_MIN, message = VIBRATION_MESSAGE)
        @DecimalMax(value = VIBRATION_MAX, message = VIBRATION_MESSAGE)
        Double vibration,

        @NotNull(message = "pressure is required")
        @DecimalMin(value = PRESSURE_MIN, message = PRESSURE_MESSAGE)
        @DecimalMax(value = PRESSURE_MAX, message = PRESSURE_MESSAGE)
        Double pressure
) {}
