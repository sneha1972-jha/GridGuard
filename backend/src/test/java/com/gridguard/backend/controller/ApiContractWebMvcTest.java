package com.gridguard.backend.controller;

import com.gridguard.backend.ai.AiPredictionRequest;
import com.gridguard.backend.ai.AiPredictionResponse;
import com.gridguard.backend.ai.AiPredictionService;
import com.gridguard.backend.model.Alert;
import com.gridguard.backend.model.Asset;
import com.gridguard.backend.model.Maintenance;
import com.gridguard.backend.model.Sensor;
import com.gridguard.backend.service.AlertService;
import com.gridguard.backend.service.AssetService;
import com.gridguard.backend.service.MaintenanceService;
import com.gridguard.backend.service.SensorHistoryService;
import com.gridguard.backend.service.SensorService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.client.ResourceAccessException;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Web-layer contract tests for every REST controller. Only the MVC layer
 * (controllers, JSON mapping, GlobalExceptionHandler, CORS) is started; all
 * services are Mockito mocks, so no database or ML service is touched.
 * Expected paths, status codes and JSON fields are the ones the React
 * frontend (frontend/src/services/api.js) relies on today.
 */
@WebMvcTest
class ApiContractWebMvcTest {

    private static final String FRONTEND_ORIGIN = "http://localhost:5173";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AssetService assetService;

    @MockitoBean
    private SensorService sensorService;

    @MockitoBean
    private SensorHistoryService sensorHistoryService;

    @MockitoBean
    private AlertService alertService;

    @MockitoBean
    private MaintenanceService maintenanceService;

    @MockitoBean
    private AiPredictionService aiPredictionService;

    private Asset asset;

    @BeforeEach
    void setUp() {
        asset = new Asset("Transformer-03", "TRANSFORMER", "Substation-C", "ACTIVE");
        asset.setId(2L);
    }

    private static <T> T withId(T entity, long id) {
        ReflectionTestUtils.setField(entity, "id", id);
        return entity;
    }

    @Test
    @DisplayName("GET /api/health returns the plain-text health message")
    void health() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(content().string("GridGuard 2.0 Backend is Running!"));
    }

    @Nested
    @DisplayName("/api/assets")
    class Assets {

        @Test
        @DisplayName("GET lists assets with id, name, type, location and status")
        void list() throws Exception {
            when(assetService.getAllAssets()).thenReturn(List.of(asset));

            mockMvc.perform(get("/api/assets"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$[0].id").value(2))
                    .andExpect(jsonPath("$[0].name").value("Transformer-03"))
                    .andExpect(jsonPath("$[0].type").value("TRANSFORMER"))
                    .andExpect(jsonPath("$[0].location").value("Substation-C"))
                    .andExpect(jsonPath("$[0].status").value("ACTIVE"));
        }

        @Test
        @DisplayName("POST with a valid body creates the asset")
        void createValid() throws Exception {
            when(assetService.addAsset(any(Asset.class))).thenAnswer(invocation -> {
                Asset saved = invocation.getArgument(0);
                saved.setId(10L);
                return saved;
            });

            mockMvc.perform(post("/api/assets")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"name":"Pump-03","type":"PUMP","location":"Plant-B","status":"ACTIVE"}
                                    """))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.id").value(10))
                    .andExpect(jsonPath("$.name").value("Pump-03"));
        }

        @Test
        @DisplayName("POST with blank fields returns 400 with per-field errors")
        void createInvalid() throws Exception {
            mockMvc.perform(post("/api/assets")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"name":"","type":"PUMP","location":"","status":"ACTIVE"}
                                    """))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.status").value(400))
                    .andExpect(jsonPath("$.message").value("Validation failed"))
                    .andExpect(jsonPath("$.errors.name").value("Asset name is required"))
                    .andExpect(jsonPath("$.errors.location").value("Asset location is required"));

            verify(assetService, never()).addAsset(any());
        }

        @Test
        @DisplayName("PUT on a missing asset returns 404")
        void updateMissing() throws Exception {
            when(assetService.updateAsset(eq(99L), any(Asset.class))).thenReturn(Optional.empty());

            mockMvc.perform(put("/api/assets/99")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"name":"X","type":"PUMP","location":"Y","status":"ACTIVE"}
                                    """))
                    .andExpect(status().isNotFound());
        }

        @Test
        @DisplayName("DELETE returns 204 when the asset existed and 404 when it did not")
        void delete204And404() throws Exception {
            when(assetService.deleteAsset(2L)).thenReturn(true);
            when(assetService.deleteAsset(99L)).thenReturn(false);

            mockMvc.perform(delete("/api/assets/2")).andExpect(status().isNoContent());
            mockMvc.perform(delete("/api/assets/99")).andExpect(status().isNotFound());
        }
    }

    @Nested
    @DisplayName("/api/sensors")
    class Sensors {

        private Sensor storedReading() {
            Sensor sensor = withId(new Sensor(), 15L);
            sensor.setTemperature(85.0);
            sensor.setVibration(4.5);
            sensor.setPressure(120.0);
            sensor.setAiPrediction("ANOMALY");
            sensor.setAnomalyScore(-0.0016);
            sensor.setAsset(asset);
            ReflectionTestUtils.setField(sensor, "recordedAt", Instant.parse("2026-12-19T06:30:00Z"));
            return sensor;
        }

        private Sensor legacyReading() {
            Sensor sensor = withId(new Sensor(), 1L);
            sensor.setTemperature(65.5);
            sensor.setVibration(2.3);
            sensor.setAsset(asset);
            return sensor;
        }

        @Test
        @DisplayName("GET lists readings with AI fields and the nested asset")
        void list() throws Exception {
            when(sensorService.getAllSensors()).thenReturn(List.of(storedReading()));

            mockMvc.perform(get("/api/sensors"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$[0].id").value(15))
                    .andExpect(jsonPath("$[0].temperature").value(85.0))
                    .andExpect(jsonPath("$[0].vibration").value(4.5))
                    .andExpect(jsonPath("$[0].pressure").value(120.0))
                    .andExpect(jsonPath("$[0].aiPrediction").value("ANOMALY"))
                    .andExpect(jsonPath("$[0].anomalyScore").value(-0.0016))
                    .andExpect(jsonPath("$[0].asset.id").value(2))
                    .andExpect(jsonPath("$[0].asset.name").value("Transformer-03"))
                    .andExpect(jsonPath("$[0].recordedAt").value("2026-12-19T06:30:00Z"));
        }

        @Test
        @DisplayName("GET includes recordedAt as null for readings stored before Step 2")
        void legacyReadingHasNullRecordedAt() throws Exception {
            when(sensorService.getAllSensors()).thenReturn(List.of(legacyReading()));

            mockMvc.perform(get("/api/sensors"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$[0].id").value(1))
                    .andExpect(jsonPath("$[0].recordedAt").isEmpty());
        }

        @Test
        @DisplayName("POST ignores a client-supplied recordedAt (server assigns it)")
        void clientRecordedAtIgnored() throws Exception {
            when(sensorService.addSensor(any(Sensor.class)))
                    .thenAnswer(invocation -> invocation.getArgument(0));

            mockMvc.perform(post("/api/sensors")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"temperature":55.0,"vibration":2.0,"pressure":100.0,
                                     "asset":{"id":2},"recordedAt":"2000-01-01T00:00:00Z"}
                                    """))
                    .andExpect(status().isOk());

            ArgumentCaptor<Sensor> captor = ArgumentCaptor.forClass(Sensor.class);
            verify(sensorService).addSensor(captor.capture());
            assertThat(captor.getValue().getRecordedAt()).isNull();
        }

        @Test
        @DisplayName("GET /latest returns the latest reading of each asset")
        void latest() throws Exception {
            when(sensorHistoryService.getLatestPerAsset()).thenReturn(List.of(storedReading()));

            mockMvc.perform(get("/api/sensors/latest"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$[0].id").value(15))
                    .andExpect(jsonPath("$[0].asset.id").value(2))
                    .andExpect(jsonPath("$[0].recordedAt").value("2026-12-19T06:30:00Z"));
        }

        @Test
        @DisplayName("GET /history returns readings for the asset, default limit 50")
        void history() throws Exception {
            when(sensorHistoryService.getHistory(2L, 50))
                    .thenReturn(Optional.of(List.of(legacyReading(), storedReading())));

            mockMvc.perform(get("/api/sensors/history").param("assetId", "2"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$[0].id").value(1))
                    .andExpect(jsonPath("$[1].id").value(15));
        }

        @Test
        @DisplayName("GET /history passes an explicit limit through")
        void historyWithLimit() throws Exception {
            when(sensorHistoryService.getHistory(2L, 5)).thenReturn(Optional.of(List.of()));

            mockMvc.perform(get("/api/sensors/history").param("assetId", "2").param("limit", "5"))
                    .andExpect(status().isOk())
                    .andExpect(content().json("[]"));
        }

        @Test
        @DisplayName("GET /history for an unknown asset returns 404")
        void historyUnknownAsset() throws Exception {
            when(sensorHistoryService.getHistory(999L, 50)).thenReturn(Optional.empty());

            mockMvc.perform(get("/api/sensors/history").param("assetId", "999"))
                    .andExpect(status().isNotFound());
        }

        @Test
        @DisplayName("GET /history rejects limits outside 1..500 and a missing assetId with 400")
        void historyBadRequests() throws Exception {
            mockMvc.perform(get("/api/sensors/history").param("assetId", "2").param("limit", "0"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value("limit must be between 1 and 500"));
            mockMvc.perform(get("/api/sensors/history").param("assetId", "2").param("limit", "501"))
                    .andExpect(status().isBadRequest());
            mockMvc.perform(get("/api/sensors/history"))
                    .andExpect(status().isBadRequest());
            verify(sensorHistoryService, never()).getHistory(any(), org.mockito.ArgumentMatchers.anyInt());
        }

        @Test
        @DisplayName("POST passes the reading (with asset id) to SensorService.addSensor")
        void create() throws Exception {
            when(sensorService.addSensor(any(Sensor.class)))
                    .thenAnswer(invocation -> invocation.getArgument(0));

            mockMvc.perform(post("/api/sensors")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"temperature":55.0,"vibration":2.0,"pressure":100.0,"asset":{"id":2}}
                                    """))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.temperature").value(55.0));

            ArgumentCaptor<Sensor> captor = ArgumentCaptor.forClass(Sensor.class);
            verify(sensorService).addSensor(captor.capture());
            assertThat(captor.getValue().getPressure()).isEqualTo(100.0);
            assertThat(captor.getValue().getAsset().getId()).isEqualTo(2L);
        }

        @Test
        @DisplayName("POST is not validated: an empty body still reaches the service")
        void createIsNotValidated() throws Exception {
            when(sensorService.addSensor(any(Sensor.class)))
                    .thenAnswer(invocation -> invocation.getArgument(0));

            mockMvc.perform(post("/api/sensors")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{}"))
                    .andExpect(status().isOk());

            verify(sensorService).addSensor(any(Sensor.class));
        }

        @Test
        @DisplayName("GET by id returns the reading when it exists")
        void getById() throws Exception {
            when(sensorService.getSensorById(15L)).thenReturn(Optional.of(storedReading()));

            mockMvc.perform(get("/api/sensors/15"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.id").value(15));
        }

        @Test
        @DisplayName("GET by id for a missing reading returns 200 with an empty body (no 404)")
        void getMissingById() throws Exception {
            when(sensorService.getSensorById(999L)).thenReturn(Optional.empty());

            mockMvc.perform(get("/api/sensors/999"))
                    .andExpect(status().isOk())
                    .andExpect(content().string(""));
        }

        @Test
        @DisplayName("DELETE returns 200 with no body")
        void deleteReading() throws Exception {
            mockMvc.perform(delete("/api/sensors/15"))
                    .andExpect(status().isOk())
                    .andExpect(content().string(""));

            verify(sensorService).deleteSensor(15L);
        }
    }

    @Nested
    @DisplayName("/api/alerts")
    class Alerts {

        private Alert alert(String status) {
            Alert alert = withId(new Alert(), 8L);
            alert.setMessage("AI detected anomaly: Temperature=85.0");
            alert.setSeverity("WARNING");
            alert.setStatus(status);
            alert.setAsset(asset);
            ReflectionTestUtils.setField(alert, "createdAt", LocalDateTime.of(2026, 12, 17, 23, 14, 33));
            return alert;
        }

        @Test
        @DisplayName("GET lists alerts with message, severity, status, createdAt and asset")
        void list() throws Exception {
            when(alertService.getAllAlerts()).thenReturn(List.of(alert("ACTIVE")));

            mockMvc.perform(get("/api/alerts"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$[0].id").value(8))
                    .andExpect(jsonPath("$[0].severity").value("WARNING"))
                    .andExpect(jsonPath("$[0].status").value("ACTIVE"))
                    .andExpect(jsonPath("$[0].createdAt").value("2026-12-17T23:14:33"))
                    .andExpect(jsonPath("$[0].asset.name").value("Transformer-03"));
        }

        @Test
        @DisplayName("PUT /{id}/status?status=RESOLVED updates the alert")
        void resolve() throws Exception {
            when(alertService.updateAlertStatus(8L, "RESOLVED"))
                    .thenReturn(Optional.of(alert("RESOLVED")));

            mockMvc.perform(put("/api/alerts/8/status").param("status", "RESOLVED"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("RESOLVED"));
        }

        @Test
        @DisplayName("PUT status on a missing alert returns 404")
        void resolveMissing() throws Exception {
            when(alertService.updateAlertStatus(99L, "RESOLVED")).thenReturn(Optional.empty());

            mockMvc.perform(put("/api/alerts/99/status").param("status", "RESOLVED"))
                    .andExpect(status().isNotFound());
        }

        @Test
        @DisplayName("PUT status accepts any string; the value is not validated")
        void statusNotValidated() throws Exception {
            when(alertService.updateAlertStatus(8L, "NOT_A_STATUS"))
                    .thenReturn(Optional.of(alert("NOT_A_STATUS")));

            mockMvc.perform(put("/api/alerts/8/status").param("status", "NOT_A_STATUS"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("NOT_A_STATUS"));
        }
    }

    @Nested
    @DisplayName("/api/maintenance")
    class MaintenanceEndpoints {

        @Test
        @DisplayName("POST maps the frontend payload: ISO date and asset by id")
        void create() throws Exception {
            when(maintenanceService.createMaintenance(any(Maintenance.class)))
                    .thenAnswer(invocation -> withId(invocation.getArgument(0), 5L));

            mockMvc.perform(post("/api/maintenance")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"description":"Inspect bushings","scheduledDate":"2026-12-31","asset":{"id":9}}
                                    """))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.id").value(5))
                    .andExpect(jsonPath("$.scheduledDate").value("2026-12-31"))
                    .andExpect(jsonPath("$.asset.id").value(9));

            ArgumentCaptor<Maintenance> captor = ArgumentCaptor.forClass(Maintenance.class);
            verify(maintenanceService).createMaintenance(captor.capture());
            assertThat(captor.getValue().getDescription()).isEqualTo("Inspect bushings");
            assertThat(captor.getValue().getScheduledDate()).isEqualTo(LocalDate.of(2026, 12, 31));
            assertThat(captor.getValue().getAsset().getId()).isEqualTo(9L);
            // Defaulting to PENDING happens in @PrePersist, not in the controller.
            assertThat(captor.getValue().getStatus()).isNull();
        }

        @Test
        @DisplayName("PUT /{id}/status passes the exact status string through")
        void updateStatus() throws Exception {
            Maintenance record = withId(new Maintenance(), 5L);
            record.setStatus("IN_PROGRESS");
            when(maintenanceService.updateMaintenanceStatus(5L, "IN_PROGRESS"))
                    .thenReturn(Optional.of(record));

            mockMvc.perform(put("/api/maintenance/5/status").param("status", "IN_PROGRESS"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("IN_PROGRESS"));
        }

        @Test
        @DisplayName("PUT status on a missing record returns 404")
        void updateMissing() throws Exception {
            when(maintenanceService.updateMaintenanceStatus(99L, "COMPLETED"))
                    .thenReturn(Optional.empty());

            mockMvc.perform(put("/api/maintenance/99/status").param("status", "COMPLETED"))
                    .andExpect(status().isNotFound());
        }

        @Test
        @DisplayName("DELETE returns 204")
        void deleteRecord() throws Exception {
            mockMvc.perform(delete("/api/maintenance/5")).andExpect(status().isNoContent());
            verify(maintenanceService).deleteMaintenance(5L);
        }
    }

    @Nested
    @DisplayName("/api/ai/predict")
    class AiPredict {

        @Test
        @DisplayName("POST returns the ML result with the snake_case anomaly_score field")
        void predict() throws Exception {
            when(aiPredictionService.predict(new AiPredictionRequest(85.0, 4.5, 120.0)))
                    .thenReturn(new AiPredictionResponse(85.0, 4.5, 120.0, "ANOMALY", -0.0016));

            mockMvc.perform(post("/api/ai/predict")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"temperature":85.0,"vibration":4.5,"pressure":120.0}
                                    """))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.temperature").value(85.0))
                    .andExpect(jsonPath("$.vibration").value(4.5))
                    .andExpect(jsonPath("$.pressure").value(120.0))
                    .andExpect(jsonPath("$.prediction").value("ANOMALY"))
                    .andExpect(jsonPath("$.anomaly_score").value(-0.0016));
        }

        @Test
        @DisplayName("ML service down: no handler maps the exception, so it escapes the controller")
        void mlUnavailableIsUnhandled() {
            when(aiPredictionService.predict(any()))
                    .thenThrow(new ResourceAccessException("Connection refused"));

            // MockMvc rethrows unhandled exceptions; a running server returns them as HTTP 500.
            assertThatThrownBy(() -> mockMvc.perform(post("/api/ai/predict")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                            {"temperature":55.0,"vibration":2.0,"pressure":100.0}
                            """)))
                    .hasRootCauseInstanceOf(ResourceAccessException.class);
        }
    }

    @Nested
    @DisplayName("CORS")
    class Cors {

        @Test
        @DisplayName("requests from the Vite dev server origin are allowed")
        void allowsFrontendOrigin() throws Exception {
            when(assetService.getAllAssets()).thenReturn(List.of());

            mockMvc.perform(get("/api/assets").header("Origin", FRONTEND_ORIGIN))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Access-Control-Allow-Origin", FRONTEND_ORIGIN));
        }

        @Test
        @DisplayName("requests from any other origin are rejected with 403")
        void rejectsOtherOrigins() throws Exception {
            mockMvc.perform(get("/api/assets").header("Origin", "http://evil.example"))
                    .andExpect(status().isForbidden());
        }
    }
}
