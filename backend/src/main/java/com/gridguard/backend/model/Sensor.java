
package com.gridguard.backend.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Entity
public class Sensor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    // Assigned by the database; a client-supplied id is ignored so a POST
    // can never overwrite an existing record.
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private Long id;

    private Double temperature;
    private Double vibration;
    private Double pressure;
    private String aiPrediction;
private Double anomalyScore;
    @ManyToOne
    @JoinColumn(name = "asset_id")
    private Asset asset;

    // When the reading was first stored. Assigned by the server on insert only:
    // updatable = false keeps it unchanged when SensorService saves the AI
    // result onto the same row, and READ_ONLY ignores any client-sent value.
    // Readings stored before this column existed keep a null value.
    @Column(name = "recorded_at", updatable = false)
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private Instant recordedAt;

    public Sensor() {
    }

    @PrePersist
    void onCreate() {
        // The column stores microseconds (timestamp(6)); truncating here keeps
        // the value returned by POST identical to the stored one.
        recordedAt = Instant.now().truncatedTo(ChronoUnit.MICROS);
    }

    public Instant getRecordedAt() {
        return recordedAt;
    }

    public Long getId() {
        return id;
    }

    public Double getTemperature() {
        return temperature;
    }

    public void setTemperature(Double temperature) {
        this.temperature = temperature;
    }

    public Double getVibration() {
        return vibration;
    }

    public void setVibration(Double vibration) {
        this.vibration = vibration;
    }

    public Double getPressure() {
        return pressure;
    }

    public void setPressure(Double pressure) {
        this.pressure = pressure;
    }

    public Asset getAsset() {
        return asset;
    }

    public void setAsset(Asset asset) {
        this.asset = asset;
    }
    public String getAiPrediction() {
    return aiPrediction;
}

public void setAiPrediction(String aiPrediction) {
    this.aiPrediction = aiPrediction;
}

public Double getAnomalyScore() {
    return anomalyScore;
}

public void setAnomalyScore(Double anomalyScore) {
    this.anomalyScore = anomalyScore;
}
}
