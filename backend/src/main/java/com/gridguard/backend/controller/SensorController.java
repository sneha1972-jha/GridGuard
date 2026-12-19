
package com.gridguard.backend.controller;

import com.gridguard.backend.model.Sensor;
import com.gridguard.backend.service.SensorHistoryService;
import com.gridguard.backend.service.SensorService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@CrossOrigin(origins = "http://localhost:5173")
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
    public ResponseEntity<?> getHistory(
            @RequestParam Long assetId,
            @RequestParam(defaultValue = "" + SensorHistoryService.DEFAULT_LIMIT) int limit) {
        if (limit < 1 || limit > SensorHistoryService.MAX_LIMIT) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", 400,
                    "message", "limit must be between 1 and " + SensorHistoryService.MAX_LIMIT));
        }
        return sensorHistoryService.getHistory(assetId, limit)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping
    public List<Sensor> getAllSensors() {
        return sensorService.getAllSensors();
    }

    @GetMapping("/{id}")
    public Sensor getSensorById(@PathVariable Long id) {
        return sensorService.getSensorById(id).orElse(null);
    }

    @PostMapping
    public Sensor addSensor(@RequestBody Sensor sensor) {
        return sensorService.addSensor(sensor);
    }

    @DeleteMapping("/{id}")
    public void deleteSensor(@PathVariable Long id) {
        sensorService.deleteSensor(id);
    }
}

