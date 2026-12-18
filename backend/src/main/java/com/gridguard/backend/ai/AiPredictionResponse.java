
package com.gridguard.backend.ai;

public record AiPredictionResponse(
    double temperature,
    double vibration,
    double pressure,
    String prediction,
    double anomaly_score
) {}
