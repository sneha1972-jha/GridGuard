package com.gridguard.backend.ai;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

import java.time.Duration;

/** Location of the FastAPI ML service and how long to wait for it (gridguard.ml.*). */
@ConfigurationProperties(prefix = "gridguard.ml")
public record MlServiceProperties(
        @DefaultValue("http://localhost:8000") String baseUrl,
        @DefaultValue("2s") Duration connectTimeout,
        @DefaultValue("5s") Duration readTimeout) {
}
