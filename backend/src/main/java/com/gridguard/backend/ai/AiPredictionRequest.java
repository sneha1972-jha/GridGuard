package com.gridguard.backend.ai;

public record AiPredictionRequest(
    double temperature,
    double vibration,
    double pressure
) {}