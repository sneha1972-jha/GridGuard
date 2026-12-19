package com.gridguard.backend.controller;

import com.gridguard.backend.dto.SensorReadingRequest;
import com.gridguard.backend.exception.InvalidRequestException;
import com.gridguard.backend.exception.ResourceNotFoundException;
import com.gridguard.backend.model.Sensor;
import com.gridguard.backend.service.SensorHistoryService;
import com.gridguard.backend.service.SensorService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/sensors")
public class SensorController {

    private final SensorService sensorService;
    private final SensorHistoryService sensorHistoryService;

    public SensorController(SensorService sensorService,
                            SensorHistoryService sensorHistoryService) {
        this.sensorService = sensorService;
        this.sensorHistoryService = sensorHistoryService;
    }

    // Literal paths such as /latest and /history take precedence over /{id}.
    @GetMapping("/latest")
    public List<Sensor> getLatestReadings() {
        return sensorHistoryService.getLatestPerAsset();
    }

    @GetMapping("/history")
    public List<Sensor> getHistory(
            @RequestParam Long assetId,
            @RequestParam(defaultValue = "" + SensorHistoryService.DEFAULT_LIMIT) int limit) {
        if (limit < 1 || limit > SensorHistoryService.MAX_LIMIT) {
            throw new InvalidRequestException(
                    "limit must be between 1 and " + SensorHistoryService.MAX_LIMIT);
        }
        return sensorHistoryService.getHistory(assetId, limit)
                .orElseThrow(() -> new ResourceNotFoundException("Asset", assetId));
    }

    @GetMapping
    public List<Sensor> getAllSensors() {
        return sensorService.getAllSensors();
    }

    @GetMapping("/{id}")
    public Sensor getSensorById(@PathVariable Long id) {
        return sensorService.getSensorById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Sensor reading", id));
    }

    // All three values and an existing asset are required (400 / 404 otherwise).
    @PostMapping
    public Sensor addSensor(@Valid @RequestBody SensorReadingRequest request) {
        return sensorService.addSensor(request.toSensor());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSensor(@PathVariable Long id) {
        sensorService.deleteSensor(id);
        return ResponseEntity.noContent().build();
    }
}
