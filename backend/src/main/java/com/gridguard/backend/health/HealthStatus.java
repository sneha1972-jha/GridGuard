package com.gridguard.backend.health;

/** Overall condition of an asset. NO_DATA: no stored readings, so nothing can be assessed. */
public enum HealthStatus {
    HEALTHY,
    WARNING,
    CRITICAL,
    NO_DATA
}
