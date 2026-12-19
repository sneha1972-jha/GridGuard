package com.gridguard.backend.controller;

import com.gridguard.backend.ai.AiPredictionRequest;
import com.gridguard.backend.ai.AiPredictionResponse;
import com.gridguard.backend.ai.AiPredictionService;
import com.gridguard.backend.ai.AiServiceException;
import com.gridguard.backend.exception.ConflictException;
import com.gridguard.backend.exception.InvalidRequestException;
import com.gridguard.backend.exception.ResourceNotFoundException;
import com.gridguard.backend.health.AssetHealthResponse;
import com.gridguard.backend.health.AssetHealthService;
import com.gridguard.backend.health.HealthStatus;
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
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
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
 * Successful paths, status codes and JSON fields are the ones the React
 * frontend (frontend/src/services/api.js) relies on. Every error uses the
 * ApiError shape: timestamp, status, error, message, path (+ errors for
 * validation failures).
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

    @MockitoBean
    private AssetHealthService assetHealthService;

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

    private static void assertApiError(org.springframework.test.web.servlet.ResultActions result,
                                       int status, String message, String path) throws Exception {
        result.andExpect(status().is(status))
                .andExpect(jsonPath("$.status").value(status))
                .andExpect(jsonPath("$.error").value(HttpStatus.valueOf(status).getReasonPhrase()))
                .andExpect(jsonPath("$.message").value(message))
                .andExpect(jsonPath("$.path").value(path))
                .andExpect(jsonPath("$.timestamp").isNotEmpty());
    }

    @Test
    @DisplayName("GET /api/health returns the plain-text health message")
    void health() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(content().string("GridGuard 2.0 Backend is Running!"));
    }

    @Nested
    @DisplayName("/api/assets/health")
    class AssetHealth {

        private AssetHealthResponse noData() {
            return new AssetHealthResponse(9L, "test-phase2", "PUMP", "ACTIVE", HealthStatus.NO_DATA,
                    null, null, "No sensor readings are stored for this asset.", "Heuristic",
                    Instant.parse("2026-12-19T10:00:00Z"),
                    new AssetHealthResponse.Limits(70.0, 3.0, "Pressure is displayed only"),
                    null, List.of(),
                    new AssetHealthResponse.History(10, 0, 3, false, 0, null, null, null),
                    new AssetHealthResponse.MlSignal("NOT_ANALYSED", null, null, "No readings", false, "synthetic"),
                    List.of(), List.of(),
                    List.of(new AssetHealthResponse.Recommendation("CHECK_DATA_SOURCE", "Check sensors")),
                    List.of());
        }

        @Test
        @DisplayName("GET lists health for every asset")
        void list() throws Exception {
            when(assetHealthService.assessAll()).thenReturn(List.of(noData()));

            mockMvc.perform(get("/api/assets/health"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$[0].assetId").value(9))
                    .andExpect(jsonPath("$[0].health").value("NO_DATA"))
                    .andExpect(jsonPath("$[0].score").doesNotExist())
                    .andExpect(jsonPath("$[0].limits.vibrationMax").value(3.0))
                    .andExpect(jsonPath("$[0].ml.prediction").value("NOT_ANALYSED"))
                    .andExpect(jsonPath("$[0].recommendations[0].code").value("CHECK_DATA_SOURCE"))
                    .andExpect(jsonPath("$[0].assessedAt").value("2026-12-19T10:00:00Z"));
        }

        @Test
        @DisplayName("GET /{id}/health returns one asset")
        void single() throws Exception {
            when(assetHealthService.assess(9L)).thenReturn(Optional.of(noData()));

            mockMvc.perform(get("/api/assets/9/health"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.assetName").value("test-phase2"));
        }

        @Test
        @DisplayName("GET /{id}/health for an unknown asset is a 404 ApiError")
        void unknown() throws Exception {
            when(assetHealthService.assess(404L)).thenReturn(Optional.empty());

            mockMvc.perform(get("/api/assets/404/health"))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.status").value(404))
                    .andExpect(jsonPath("$.path").value("/api/assets/404/health"))
                    .andExpect(jsonPath("$.message").exists());
        }

        @Test
        @DisplayName("GET /api/assets/{id} still reaches the asset endpoint")
        void assetRouteUnaffected() throws Exception {
            when(assetService.getAssetById(2L)).thenReturn(Optional.of(asset));

            mockMvc.perform(get("/api/assets/2"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.name").value("Transformer-03"));
        }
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
                    .andExpect(jsonPath("$.errors.location").value("Asset location is required"))
                    .andExpect(jsonPath("$.path").value("/api/assets"))
                    .andExpect(jsonPath("$.timestamp").isNotEmpty());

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
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.message").value("Asset 99 not found"));
        }

        @Test
        @DisplayName("GET by id returns 404 with an error body for a missing asset")
        void getMissing() throws Exception {
            when(assetService.getAssetById(99L)).thenReturn(Optional.empty());

            assertApiError(mockMvc.perform(get("/api/assets/99")), 404, "Asset 99 not found", "/api/assets/99");
        }

        @Test
        @DisplayName("DELETE returns 204 when deleted, 404 when missing, 409 while records refer to it")
        void deleteOutcomes() throws Exception {
            doThrow(new ResourceNotFoundException("Asset", 99L)).when(assetService).deleteAsset(99L);
            doThrow(new ConflictException("Asset 2 cannot be deleted because it still has 13 sensor reading(s), "
                    + "8 alert(s) and 0 maintenance record(s)")).when(assetService).deleteAsset(2L);

            mockMvc.perform(delete("/api/assets/7")).andExpect(status().isNoContent());
            verify(assetService).deleteAsset(7L);
            assertApiError(mockMvc.perform(delete("/api/assets/99")), 404, "Asset 99 not found", "/api/assets/99");
            assertApiError(mockMvc.perform(delete("/api/assets/2")), 409,
                    "Asset 2 cannot be deleted because it still has 13 sensor reading(s), "
                            + "8 alert(s) and 0 maintenance record(s)", "/api/assets/2");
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

            assertApiError(mockMvc.perform(get("/api/sensors/history").param("assetId", "999")),
                    404, "Asset 999 not found", "/api/sensors/history");
        }

        @Test
        @DisplayName("GET /history rejects limits outside 1..500 and a missing assetId with 400")
        void historyBadRequests() throws Exception {
            assertApiError(mockMvc.perform(get("/api/sensors/history").param("assetId", "2").param("limit", "0")),
                    400, "limit must be between 1 and 500", "/api/sensors/history");
            mockMvc.perform(get("/api/sensors/history").param("assetId", "2").param("limit", "501"))
                    .andExpect(status().isBadRequest());
            assertApiError(mockMvc.perform(get("/api/sensors/history")),
                    400, "Required parameter 'assetId' is missing", "/api/sensors/history");
            assertApiError(mockMvc.perform(get("/api/sensors/history").param("assetId", "abc")),
                    400, "Parameter 'assetId' has an invalid value", "/api/sensors/history");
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
        @DisplayName("POST ignores a client-supplied id and AI fields")
        void clientIdIgnored() throws Exception {
            when(sensorService.addSensor(any(Sensor.class)))
                    .thenAnswer(invocation -> invocation.getArgument(0));

            mockMvc.perform(post("/api/sensors")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"id":5,"temperature":55.0,"vibration":2.0,"pressure":100.0,
                                     "aiPrediction":"ANOMALY","anomalyScore":-1.0,"asset":{"id":2}}
                                    """))
                    .andExpect(status().isOk());

            ArgumentCaptor<Sensor> captor = ArgumentCaptor.forClass(Sensor.class);
            verify(sensorService).addSensor(captor.capture());
            assertThat(captor.getValue().getId()).isNull();
            assertThat(captor.getValue().getAiPrediction()).isNull();
            assertThat(captor.getValue().getAnomalyScore()).isNull();
        }

        @Test
        @DisplayName("POST with an empty body returns 400 listing every required field")
        void createRequiresAllFields() throws Exception {
            mockMvc.perform(post("/api/sensors")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{}"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value("Validation failed"))
                    .andExpect(jsonPath("$.errors.temperature").value("temperature is required"))
                    .andExpect(jsonPath("$.errors.vibration").value("vibration is required"))
                    .andExpect(jsonPath("$.errors.pressure").value("pressure is required"))
                    .andExpect(jsonPath("$.errors.asset").value("asset is required"));

            verify(sensorService, never()).addSensor(any());
        }

        @Test
        @DisplayName("POST rejects values outside the ranges and an asset without id")
        void createRejectsOutOfRange() throws Exception {
            mockMvc.perform(post("/api/sensors")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"temperature":200.1,"vibration":-0.1,"pressure":300.01,"asset":{}}
                                    """))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors.temperature").value("temperature must be between -50 and 200 °C"))
                    .andExpect(jsonPath("$.errors.vibration").value("vibration must be between 0 and 50"))
                    .andExpect(jsonPath("$.errors.pressure").value("pressure must be between 0 and 300"))
                    .andExpect(jsonPath("$.errors['asset.id']").value("asset.id is required"));

            mockMvc.perform(post("/api/sensors")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"temperature":-50.5,"vibration":50.5,"pressure":-1,"asset":{"id":2}}
                                    """))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors.temperature").exists())
                    .andExpect(jsonPath("$.errors.vibration").exists())
                    .andExpect(jsonPath("$.errors.pressure").exists());

            verify(sensorService, never()).addSensor(any());
        }

        @Test
        @DisplayName("POST accepts values exactly at the range limits")
        void createAcceptsBoundaries() throws Exception {
            when(sensorService.addSensor(any(Sensor.class)))
                    .thenAnswer(invocation -> invocation.getArgument(0));

            mockMvc.perform(post("/api/sensors").contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"temperature":-50,"vibration":0,"pressure":0,"asset":{"id":2}}
                                    """))
                    .andExpect(status().isOk());
            mockMvc.perform(post("/api/sensors").contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"temperature":200,"vibration":50,"pressure":300,"asset":{"id":2}}
                                    """))
                    .andExpect(status().isOk());
        }

        @Test
        @DisplayName("POST for an unknown asset returns the service's 404")
        void createUnknownAsset() throws Exception {
            when(sensorService.addSensor(any(Sensor.class)))
                    .thenThrow(new ResourceNotFoundException("Asset", 999L));

            assertApiError(mockMvc.perform(post("/api/sensors").contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"temperature":55,"vibration":2,"pressure":100,"asset":{"id":999}}
                                    """)),
                    404, "Asset 999 not found", "/api/sensors");
        }

        @Test
        @DisplayName("malformed JSON returns 400 with the standard error body")
        void malformedJson() throws Exception {
            assertApiError(mockMvc.perform(post("/api/sensors").contentType(MediaType.APPLICATION_JSON)
                            .content("{\"temperature\": ")),
                    400, "Request body is missing or malformed", "/api/sensors");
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
        @DisplayName("GET by id for a missing reading returns 404")
        void getMissingById() throws Exception {
            when(sensorService.getSensorById(999L)).thenReturn(Optional.empty());

            assertApiError(mockMvc.perform(get("/api/sensors/999")),
                    404, "Sensor reading 999 not found", "/api/sensors/999");
        }

        @Test
        @DisplayName("DELETE returns 204, or 404 for a missing reading")
        void deleteReading() throws Exception {
            mockMvc.perform(delete("/api/sensors/15"))
                    .andExpect(status().isNoContent())
                    .andExpect(content().string(""));
            verify(sensorService).deleteSensor(15L);

            doThrow(new ResourceNotFoundException("Sensor reading", 999L)).when(sensorService).deleteSensor(999L);
            assertApiError(mockMvc.perform(delete("/api/sensors/999")),
                    404, "Sensor reading 999 not found", "/api/sensors/999");
        }

        @Test
        @DisplayName("an unexpected exception returns 500 without internal details")
        void unexpectedError() throws Exception {
            when(sensorService.getAllSensors()).thenThrow(new IllegalStateException("db password=secret"));

            assertApiError(mockMvc.perform(get("/api/sensors")), 500, "Unexpected server error", "/api/sensors");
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
            when(alertService.updateAlertStatus(8L, "RESOLVED")).thenReturn(alert("RESOLVED"));

            mockMvc.perform(put("/api/alerts/8/status").param("status", "RESOLVED"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("RESOLVED"));
        }

        @Test
        @DisplayName("PUT status on a missing alert returns 404")
        void resolveMissing() throws Exception {
            when(alertService.updateAlertStatus(99L, "RESOLVED"))
                    .thenThrow(new ResourceNotFoundException("Alert", 99L));

            assertApiError(mockMvc.perform(put("/api/alerts/99/status").param("status", "RESOLVED")),
                    404, "Alert 99 not found", "/api/alerts/99/status");
        }

        @Test
        @DisplayName("PUT status maps an invalid value to 400 and a forbidden transition to 409")
        void statusErrors() throws Exception {
            when(alertService.updateAlertStatus(8L, "NOT_A_STATUS"))
                    .thenThrow(new InvalidRequestException("status must be one of ACTIVE, RESOLVED"));
            when(alertService.updateAlertStatus(8L, "ACTIVE"))
                    .thenThrow(new ConflictException("Alert 8 is RESOLVED and cannot be changed to ACTIVE; "
                            + "only ACTIVE to RESOLVED is allowed"));

            assertApiError(mockMvc.perform(put("/api/alerts/8/status").param("status", "NOT_A_STATUS")),
                    400, "status must be one of ACTIVE, RESOLVED", "/api/alerts/8/status");
            assertApiError(mockMvc.perform(put("/api/alerts/8/status").param("status", "ACTIVE")),
                    409, "Alert 8 is RESOLVED and cannot be changed to ACTIVE; only ACTIVE to RESOLVED is allowed",
                    "/api/alerts/8/status");
        }

        @Test
        @DisplayName("POST ignores a client-supplied id and createdAt")
        void createIgnoresServerFields() throws Exception {
            when(alertService.createAlert(any(Alert.class))).thenAnswer(invocation -> invocation.getArgument(0));

            mockMvc.perform(post("/api/alerts").contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"id":3,"createdAt":"2000-01-01T00:00:00","message":"Manual check","asset":{"id":2}}
                                    """))
                    .andExpect(status().isOk());

            ArgumentCaptor<Alert> captor = ArgumentCaptor.forClass(Alert.class);
            verify(alertService).createAlert(captor.capture());
            assertThat(captor.getValue().getId()).isNull();
            assertThat(captor.getValue().getCreatedAt()).isNull();
            assertThat(captor.getValue().getAsset().getId()).isEqualTo(2L);
        }

        @Test
        @DisplayName("GET and DELETE on a missing alert return 404")
        void missingAlert() throws Exception {
            when(alertService.getAlertById(99L)).thenReturn(Optional.empty());
            doThrow(new ResourceNotFoundException("Alert", 99L)).when(alertService).deleteAlert(99L);

            assertApiError(mockMvc.perform(get("/api/alerts/99")), 404, "Alert 99 not found", "/api/alerts/99");
            assertApiError(mockMvc.perform(delete("/api/alerts/99")), 404, "Alert 99 not found", "/api/alerts/99");
            mockMvc.perform(delete("/api/alerts/8")).andExpect(status().isNoContent());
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
            when(maintenanceService.updateMaintenanceStatus(5L, "IN_PROGRESS")).thenReturn(record);

            mockMvc.perform(put("/api/maintenance/5/status").param("status", "IN_PROGRESS"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("IN_PROGRESS"));
        }

        @Test
        @DisplayName("PUT status on a missing record returns 404")
        void updateMissing() throws Exception {
            when(maintenanceService.updateMaintenanceStatus(99L, "COMPLETED"))
                    .thenThrow(new ResourceNotFoundException("Maintenance record", 99L));

            assertApiError(mockMvc.perform(put("/api/maintenance/99/status").param("status", "COMPLETED")),
                    404, "Maintenance record 99 not found", "/api/maintenance/99/status");
        }

        @Test
        @DisplayName("PUT status with an unknown value returns 400")
        void invalidStatus() throws Exception {
            when(maintenanceService.updateMaintenanceStatus(5L, "DONE"))
                    .thenThrow(new InvalidRequestException("status must be one of PENDING, IN_PROGRESS, COMPLETED"));

            assertApiError(mockMvc.perform(put("/api/maintenance/5/status").param("status", "DONE")),
                    400, "status must be one of PENDING, IN_PROGRESS, COMPLETED", "/api/maintenance/5/status");
        }

        @Test
        @DisplayName("POST ignores a client-supplied id")
        void createIgnoresId() throws Exception {
            when(maintenanceService.createMaintenance(any(Maintenance.class)))
                    .thenAnswer(invocation -> invocation.getArgument(0));

            mockMvc.perform(post("/api/maintenance").contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"id":35,"description":"X","scheduledDate":"2026-12-31","asset":{"id":9}}
                                    """))
                    .andExpect(status().isOk());

            ArgumentCaptor<Maintenance> captor = ArgumentCaptor.forClass(Maintenance.class);
            verify(maintenanceService).createMaintenance(captor.capture());
            assertThat(captor.getValue().getId()).isNull();
        }

        @Test
        @DisplayName("DELETE returns 204, or 404 for a missing record")
        void deleteRecord() throws Exception {
            mockMvc.perform(delete("/api/maintenance/5")).andExpect(status().isNoContent());
            verify(maintenanceService).deleteMaintenance(5L);

            doThrow(new ResourceNotFoundException("Maintenance record", 99L))
                    .when(maintenanceService).deleteMaintenance(99L);
            assertApiError(mockMvc.perform(delete("/api/maintenance/99")),
                    404, "Maintenance record 99 not found", "/api/maintenance/99");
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
        @DisplayName("ML service down or timed out returns 503; an ML error returns 502")
        void mlFailures() throws Exception {
            String body = """
                    {"temperature":55.0,"vibration":2.0,"pressure":100.0}
                    """;
            when(aiPredictionService.predict(any()))
                    .thenThrow(new AiServiceException(HttpStatus.SERVICE_UNAVAILABLE,
                            "AI service is unavailable or did not respond in time", null))
                    .thenThrow(new AiServiceException(HttpStatus.BAD_GATEWAY, "AI service returned HTTP 500", null));

            assertApiError(mockMvc.perform(post("/api/ai/predict").contentType(MediaType.APPLICATION_JSON).content(body)),
                    503, "AI service is unavailable or did not respond in time", "/api/ai/predict");
            assertApiError(mockMvc.perform(post("/api/ai/predict").contentType(MediaType.APPLICATION_JSON).content(body)),
                    502, "AI service returned HTTP 500", "/api/ai/predict");
        }

        @Test
        @DisplayName("missing or out-of-range input returns 400 without calling the ML service")
        void invalidInput() throws Exception {
            mockMvc.perform(post("/api/ai/predict").contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"temperature":55.0,"vibration":2.0}
                                    """))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors.pressure").value("pressure is required"));
            mockMvc.perform(post("/api/ai/predict").contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"temperature":500.0,"vibration":2.0,"pressure":100.0}
                                    """))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors.temperature").value("temperature must be between -50 and 200 °C"));

            verify(aiPredictionService, never()).predict(any());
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
        @DisplayName("the preflight for PUT /api/alerts/{id}/status is allowed for the frontend")
        void preflightAllowed() throws Exception {
            mockMvc.perform(options("/api/alerts/8/status")
                            .header("Origin", FRONTEND_ORIGIN)
                            .header("Access-Control-Request-Method", "PUT"))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Access-Control-Allow-Origin", FRONTEND_ORIGIN));
        }

        @Test
        @DisplayName("the health endpoint is now covered by the same CORS policy")
        void healthAllowsFrontend() throws Exception {
            mockMvc.perform(get("/api/health").header("Origin", FRONTEND_ORIGIN))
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
