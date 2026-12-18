
package com.gridguard.backend.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;

@Entity
public class Sensor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Double temperature;
    private Double vibration;
    private Double pressure;
    private String aiPrediction;
private Double anomalyScore;
    @ManyToOne
    @JoinColumn(name = "asset_id")
    private Asset asset;

    public Sensor() {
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
