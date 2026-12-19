package com.gridguard.backend.dto;

import com.gridguard.backend.model.Asset;
import com.gridguard.backend.model.Sensor;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import static com.gridguard.backend.dto.SensorLimits.*;

/**
 * Body of POST /api/sensors. Only the measured values and the asset reference
 * are accepted; id, AI fields and recordedAt are always set by the server.
 */
public record SensorReadingRequest(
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
        Double pressure,

        @NotNull(message = "asset is required")
        @Valid
        AssetReference asset) {

    public record AssetReference(@NotNull(message = "asset.id is required") Long id) {
    }

    public Sensor toSensor() {
        Asset reference = new Asset();
        reference.setId(asset.id());

        Sensor sensor = new Sensor();
        sensor.setTemperature(temperature);
        sensor.setVibration(vibration);
        sensor.setPressure(pressure);
        sensor.setAsset(reference);
        return sensor;
    }
}
