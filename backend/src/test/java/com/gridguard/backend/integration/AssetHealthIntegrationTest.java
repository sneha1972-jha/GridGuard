package com.gridguard.backend.integration;

import com.gridguard.backend.ai.AiPredictionService;
import com.gridguard.backend.model.Alert;
import com.gridguard.backend.model.Asset;
import com.gridguard.backend.model.Maintenance;
import com.gridguard.backend.model.Sensor;
import com.gridguard.backend.repository.AlertRepository;
import com.gridguard.backend.repository.AssetRepository;
import com.gridguard.backend.repository.MaintenanceRepository;
import com.gridguard.backend.repository.SensorRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Health endpoints against the in-memory test database (never the real file database). */
@SpringBootTest
@AutoConfigureMockMvc
class AssetHealthIntegrationTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private AssetRepository assetRepository;
    @Autowired
    private SensorRepository sensorRepository;
    @Autowired
    private AlertRepository alertRepository;
    @Autowired
    private MaintenanceRepository maintenanceRepository;

    // Same bean override as ApiIntegrationTest so the Spring context is shared.
    @MockitoBean
    private AiPredictionService aiPredictionService;

    @AfterEach
    void cleanUp() {
        alertRepository.deleteAll();
        maintenanceRepository.deleteAll();
        sensorRepository.deleteAll();
        assetRepository.deleteAll();
    }

    private Sensor save(Asset asset, double temperature, double vibration, String prediction) {
        Sensor s = new Sensor();
        s.setTemperature(temperature);
        s.setVibration(vibration);
        s.setPressure(100.0);
        s.setAiPrediction(prediction);
        s.setAnomalyScore("ANOMALY".equals(prediction) ? -0.01 : 0.1);
        s.setAsset(asset);
        return sensorRepository.save(s);
    }

    @Test
    @DisplayName("GET /api/assets/health assesses every asset from stored data")
    void allAssets() throws Exception {
        Asset hot = assetRepository.save(new Asset("Hot-IT", "MOTOR", "Site", "ACTIVE"));
        Asset empty = assetRepository.save(new Asset("Empty-IT", "PUMP", "Store", "INACTIVE"));
        save(hot, 55, 2, "NORMAL");
        save(hot, 60, 2, "NORMAL");
        Sensor latest = save(hot, 85, 4.5, "ANOMALY");
        Alert alert = new Alert();
        alert.setMessage("High temperature detected");
        alert.setSeverity("WARNING");
        alert.setStatus("ACTIVE");
        alert.setAsset(hot);
        alertRepository.save(alert);
        Maintenance done = new Maintenance();
        done.setDescription("Old job");
        done.setScheduledDate(LocalDate.of(2026, 1, 1));
        done.setStatus("COMPLETED");
        done.setAsset(hot);
        maintenanceRepository.save(done);

        // 100 - 30 - 30 - 15 - round(25 * 1/3 = 8.33) = 17
        mockMvc.perform(get("/api/assets/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].assetId").value(hot.getId()))
                .andExpect(jsonPath("$[0].health").value("CRITICAL"))
                .andExpect(jsonPath("$[0].score").value(17))
                .andExpect(jsonPath("$[0].latestReading.id").value(latest.getId()))
                .andExpect(jsonPath("$[0].latestReading.recordedAt", notNullValue()))
                .andExpect(jsonPath("$[0].factors", hasSize(4)))
                .andExpect(jsonPath("$[0].activeAlerts", hasSize(1)))
                .andExpect(jsonPath("$[0].openMaintenance", hasSize(0)))
                .andExpect(jsonPath("$[0].ml.prediction").value("ANOMALY"))
                .andExpect(jsonPath("$[0].ml.raisedStatus").value(false))
                .andExpect(jsonPath("$[0].limits.temperatureMax").value(70.0))
                .andExpect(jsonPath("$[1].assetId").value(empty.getId()))
                .andExpect(jsonPath("$[1].health").value("NO_DATA"))
                .andExpect(jsonPath("$[1].score").doesNotExist());
    }

    @Test
    @DisplayName("GET /api/assets/{id}/health returns one assessment, 404 for an unknown asset")
    void singleAsset() throws Exception {
        Asset asset = assetRepository.save(new Asset("Calm-IT", "PUMP", "Site", "ACTIVE"));
        save(asset, 55, 2, "NORMAL");

        mockMvc.perform(get("/api/assets/{id}/health", asset.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.health").value("HEALTHY"))
                .andExpect(jsonPath("$.score").value(100))
                .andExpect(jsonPath("$.history.sufficientForTrend").value(false));

        mockMvc.perform(get("/api/assets/{id}/health", asset.getId() + 999))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }
}
