package com.gridguard.backend.service;

import com.gridguard.backend.model.Sensor;
import com.gridguard.backend.repository.AssetRepository;
import com.gridguard.backend.repository.SensorRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

/**
 * Read-only access to stored sensor readings for dashboards and charts.
 * Kept apart from SensorService so the ingestion path (thresholds, AI, alerts)
 * is untouched.
 */
@Service
public class SensorHistoryService {

    public static final int DEFAULT_LIMIT = 50;
    public static final int MAX_LIMIT = 500;

    private final SensorRepository sensorRepository;
    private final AssetRepository assetRepository;

    public SensorHistoryService(SensorRepository sensorRepository, AssetRepository assetRepository) {
        this.sensorRepository = sensorRepository;
        this.assetRepository = assetRepository;
    }

    /** The most recent stored reading of each asset that has readings. */
    public List<Sensor> getLatestPerAsset() {
        return sensorRepository.findLatestPerAsset();
    }

    /**
     * Up to {@code limit} most recent readings of one asset, oldest first so
     * they can be charted directly. Empty Optional when the asset does not exist.
     */
    public Optional<List<Sensor>> getHistory(Long assetId, int limit) {
        if (limit < 1 || limit > MAX_LIMIT) {
            throw new IllegalArgumentException(
                    "limit must be between 1 and " + MAX_LIMIT);
        }
        if (!assetRepository.existsById(assetId)) {
            return Optional.empty();
        }
        List<Sensor> newestFirst =
                sensorRepository.findByAsset_IdOrderByIdDesc(assetId, PageRequest.of(0, limit));
        List<Sensor> oldestFirst = new ArrayList<>(newestFirst);
        Collections.reverse(oldestFirst);
        return Optional.of(oldestFirst);
    }
}
