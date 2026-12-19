package com.gridguard.backend.integration;

import com.gridguard.backend.ai.AiPredictionRequest;
import com.gridguard.backend.ai.AiPredictionResponse;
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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Full stack (HTTP -> controller -> service -> JPA) against the in-memory test
 * database from src/test/resources/application.properties; never the real
 * file database. Only the ML client is mocked.
 */
@SpringBootTest
@AutoConfigureMockMvc
class ApiIntegrationTest {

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

    @MockitoBean
    private AiPredictionService aiPredictionService;

    private Asset linked;
    private Asset unlinked;
    private Sensor existingReading;

    @BeforeEach
    void setUp() {
        when(aiPredictionService.predict(any(AiPredictionRequest.class))).thenAnswer(invocation -> {
            AiPredictionRequest r = invocation.getArgument(0);
            return new AiPredictionResponse(r.temperature(), r.vibration(), r.pressure(), "NORMAL", 0.1959);
        });
        linked = assetRepository.save(new Asset("Transformer-IT", "TRANSFORMER", "Site-A", "ACTIVE"));
        unlinked = assetRepository.save(new Asset("Spare-IT", "PUMP", "Store", "INACTIVE"));

        Sensor reading = new Sensor();
        reading.setTemperature(60.0);
        reading.setVibration(2.0);
        reading.setPressure(100.0);
        reading.setAsset(linked);
        existingReading = sensorRepository.save(reading);
    }

    @AfterEach
    void cleanUp() {
        alertRepository.deleteAll();
        maintenanceRepository.deleteAll();
        sensorRepository.deleteAll();
        assetRepository.deleteAll();
    }

    private Alert savedAlert(String status) {
        Alert alert = new Alert();
        alert.setMessage("High temperature detected: 75.0°C");
        alert.setSeverity("WARNING");
        alert.setStatus(status);
        alert.setAsset(linked);
        return alertRepository.save(alert);
    }

    // H1 ------------------------------------------------------------------

    @Test
    @DisplayName("POST /api/assets with an existing id creates a new asset and leaves the old one unchanged")
    void assetCreateNeverOverwrites() throws Exception {
        mockMvc.perform(post("/api/assets").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"id\":" + linked.getId()
                                + ",\"name\":\"Intruder\",\"type\":\"PUMP\",\"location\":\"X\",\"status\":\"ACTIVE\"}"))
                .andExpect(status().isOk());

        assertThat(assetRepository.count()).isEqualTo(3);
        assertThat(assetRepository.findById(linked.getId()).orElseThrow().getName()).isEqualTo("Transformer-IT");
    }

    @Test
    @DisplayName("POST /api/sensors with an existing id creates a new reading")
    void sensorCreateNeverOverwrites() throws Exception {
        mockMvc.perform(post("/api/sensors").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"id\":" + existingReading.getId()
                                + ",\"temperature\":55,\"vibration\":2,\"pressure\":100,\"asset\":{\"id\":"
                                + linked.getId() + "}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.aiPrediction").value("NORMAL"))
                .andExpect(jsonPath("$.asset.name").value("Transformer-IT"));

        assertThat(sensorRepository.count()).isEqualTo(2);
        assertThat(sensorRepository.findById(existingReading.getId()).orElseThrow().getTemperature()).isEqualTo(60.0);
    }

    @Test
    @DisplayName("POST /api/alerts ignores id and createdAt; defaults status and severity")
    void alertCreateIgnoresServerFields() throws Exception {
        Alert existing = savedAlert("ACTIVE");

        mockMvc.perform(post("/api/alerts").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"id\":" + existing.getId() + ",\"createdAt\":\"2000-01-01T00:00:00\","
                                + "\"message\":\"Manual inspection\",\"asset\":{\"id\":" + linked.getId() + "}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.severity").value("WARNING"));

        assertThat(alertRepository.count()).isEqualTo(2);
        assertThat(alertRepository.findById(existing.getId()).orElseThrow().getMessage())
                .startsWith("High temperature detected");
        assertThat(alertRepository.findAll()).allSatisfy(alert ->
                assertThat(alert.getCreatedAt()).isAfter(LocalDateTime.now().minusMinutes(5)));
    }

    @Test
    @DisplayName("POST /api/maintenance with an existing id creates a new record")
    void maintenanceCreateNeverOverwrites() throws Exception {
        Maintenance existing = new Maintenance();
        existing.setDescription("Original");
        existing.setScheduledDate(LocalDate.of(2026, 12, 21));
        existing.setAsset(linked);
        existing = maintenanceRepository.save(existing);

        mockMvc.perform(post("/api/maintenance").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"id\":" + existing.getId() + ",\"description\":\"New\","
                                + "\"scheduledDate\":\"2026-12-31\",\"asset\":{\"id\":" + linked.getId() + "}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING"));

        assertThat(maintenanceRepository.count()).isEqualTo(2);
        assertThat(maintenanceRepository.findById(existing.getId()).orElseThrow().getDescription())
                .isEqualTo("Original");
    }

    // H3 ------------------------------------------------------------------

    @Test
    @DisplayName("DELETE of a linked asset returns 409 and deletes nothing")
    void linkedAssetDeleteRefused() throws Exception {
        savedAlert("ACTIVE");

        mockMvc.perform(delete("/api/assets/" + linked.getId()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Asset " + linked.getId()
                        + " cannot be deleted because it still has 1 sensor reading(s), 1 alert(s) "
                        + "and 0 maintenance record(s)"));

        assertThat(assetRepository.existsById(linked.getId())).isTrue();
        assertThat(sensorRepository.count()).isEqualTo(1);
        assertThat(alertRepository.count()).isEqualTo(1);
    }

    @Test
    @DisplayName("DELETE of an unlinked asset returns 204; a missing asset returns 404")
    void unlinkedAssetDelete() throws Exception {
        mockMvc.perform(delete("/api/assets/" + unlinked.getId())).andExpect(status().isNoContent());
        assertThat(assetRepository.existsById(unlinked.getId())).isFalse();

        mockMvc.perform(delete("/api/assets/" + unlinked.getId()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Asset " + unlinked.getId() + " not found"));
    }

    // M2 / M3 -------------------------------------------------------------

    @Test
    @DisplayName("POST /api/sensors for an unknown asset returns 404 and stores nothing")
    void readingForUnknownAsset() throws Exception {
        mockMvc.perform(post("/api/sensors").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"temperature\":55,\"vibration\":2,\"pressure\":100,\"asset\":{\"id\":999999}}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Asset 999999 not found"));

        assertThat(sensorRepository.count()).isEqualTo(1);
    }

    @Test
    @DisplayName("POST /api/sensors without pressure returns 400 and stores nothing")
    void readingWithoutPressure() throws Exception {
        mockMvc.perform(post("/api/sensors").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"temperature\":55,\"vibration\":2,\"asset\":{\"id\":" + linked.getId() + "}}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.pressure").value("pressure is required"));

        assertThat(sensorRepository.count()).isEqualTo(1);
    }

    @Test
    @DisplayName("GET and DELETE of a missing reading return 404")
    void missingReading() throws Exception {
        mockMvc.perform(get("/api/sensors/999999")).andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/sensors/999999")).andExpect(status().isNotFound());
        assertThat(sensorRepository.count()).isEqualTo(1);
    }

    // M4 ------------------------------------------------------------------

    @Test
    @DisplayName("alerts: lowercase 'resolved' is accepted; reopening and unknown values are refused")
    void alertStatusRules() throws Exception {
        Alert alert = savedAlert("ACTIVE");
        String url = "/api/alerts/" + alert.getId() + "/status";

        mockMvc.perform(put(url).param("status", " resolved "))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RESOLVED"));
        mockMvc.perform(put(url).param("status", "RESOLVED"))
                .andExpect(status().isOk());
        mockMvc.perform(put(url).param("status", "ACTIVE"))
                .andExpect(status().isConflict());
        mockMvc.perform(put(url).param("status", "CLOSED"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("status must be one of ACTIVE, RESOLVED"));

        assertThat(alertRepository.findById(alert.getId()).orElseThrow().getStatus()).isEqualTo("RESOLVED");
    }

    @Test
    @DisplayName("maintenance: status is normalised and validated; missing fields and unknown assets refused")
    void maintenanceRules() throws Exception {
        Maintenance record = new Maintenance();
        record.setDescription("Check");
        record.setScheduledDate(LocalDate.of(2026, 12, 21));
        record.setAsset(linked);
        record = maintenanceRepository.save(record);
        String url = "/api/maintenance/" + record.getId() + "/status";

        mockMvc.perform(put(url).param("status", "in_progress"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));
        mockMvc.perform(put(url).param("status", "DONE"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/maintenance").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"description\":\" \",\"scheduledDate\":\"2026-12-31\",\"asset\":{\"id\":"
                                + linked.getId() + "}}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("description is required"));
        mockMvc.perform(post("/api/maintenance").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"description\":\"X\",\"scheduledDate\":\"2026-12-31\",\"asset\":{\"id\":0}}"))
                .andExpect(status().isNotFound());

        assertThat(maintenanceRepository.count()).isEqualTo(1);
    }

    // M6 ------------------------------------------------------------------

    @Test
    @DisplayName("an unknown path returns 404 in the standard error shape")
    void unknownPath() throws Exception {
        mockMvc.perform(get("/api/does-not-exist"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.path").value("/api/does-not-exist"));
    }

    @Test
    @DisplayName("an unsupported method returns 405 in the standard error shape")
    void wrongMethod() throws Exception {
        mockMvc.perform(put("/api/sensors"))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(jsonPath("$.status").value(405))
                .andExpect(jsonPath("$.error").value("Method Not Allowed"));
    }
}
