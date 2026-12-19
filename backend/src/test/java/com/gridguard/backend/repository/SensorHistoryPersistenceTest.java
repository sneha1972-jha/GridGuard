package com.gridguard.backend.repository;

import com.gridguard.backend.model.Asset;
import com.gridguard.backend.model.Sensor;
import com.gridguard.backend.service.SensorHistoryService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageRequest;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Persistence tests for recordedAt, the history queries in SensorRepository and
 * SensorHistoryService. @DataJpaTest runs against an in-memory H2 database,
 * created fresh and rolled back for every test; the real file database is never used.
 */
@DataJpaTest
@Import(SensorHistoryService.class)
class SensorHistoryPersistenceTest {

    @Autowired
    private TestEntityManager entityManager;

    @Autowired
    private SensorRepository sensorRepository;

    @Autowired
    private SensorHistoryService historyService;

    private Asset transformer;
    private Asset motor;

    @BeforeEach
    void setUp() {
        transformer = entityManager.persist(new Asset("Transformer-03", "TRANSFORMER", "Substation-C", "ACTIVE"));
        motor = entityManager.persist(new Asset("Motor-01", "MOTOR", "Plant-A", "MAINTENANCE"));
    }

    private Sensor reading(Asset asset, double temperature) {
        Sensor sensor = new Sensor();
        sensor.setTemperature(temperature);
        sensor.setVibration(2.0);
        sensor.setPressure(100.0);
        sensor.setAsset(asset);
        return sensor;
    }

    private Sensor reload(Long id) {
        entityManager.flush();
        entityManager.clear();
        return entityManager.find(Sensor.class, id);
    }

    /** Inserts a row the way pre-Step-2 data looks: no recorded_at value. */
    private Long insertLegacyRow(Asset asset, double temperature) {
        entityManager.getEntityManager()
                .createNativeQuery("insert into sensor (temperature, vibration, asset_id) values (?, ?, ?)")
                .setParameter(1, temperature)
                .setParameter(2, 2.0)
                .setParameter(3, asset.getId())
                .executeUpdate();
        return ((Number) entityManager.getEntityManager()
                .createNativeQuery("select max(id) from sensor").getSingleResult()).longValue();
    }

    @Test
    @DisplayName("recordedAt is assigned by the server when a reading is first stored")
    void recordedAtAssignedOnInsert() {
        Instant before = Instant.now();
        Long id = sensorRepository.save(reading(transformer, 55.0)).getId();

        Instant recordedAt = reload(id).getRecordedAt();
        assertThat(recordedAt).isNotNull().isAfterOrEqualTo(before.minusSeconds(1))
                .isBeforeOrEqualTo(Instant.now().plusSeconds(1));
    }

    @Test
    @DisplayName("the in-memory recordedAt equals the stored value (microsecond precision)")
    void returnedTimestampMatchesStored() {
        Sensor saved = sensorRepository.save(reading(transformer, 55.0));
        Instant returned = saved.getRecordedAt();

        assertThat(returned.getNano() % 1_000).isZero();
        assertThat(reload(saved.getId()).getRecordedAt()).isEqualTo(returned);
    }

    @Test
    @DisplayName("saving the AI result onto the same reading keeps the original recordedAt")
    void recordedAtNotOverwrittenBySecondSave() throws InterruptedException {
        Sensor saved = sensorRepository.save(reading(transformer, 85.0));
        Instant original = reload(saved.getId()).getRecordedAt();

        Thread.sleep(20);
        // Mirrors SensorService.analyzeSensorWithAI: update the detached entity and save it again.
        saved.setAiPrediction("ANOMALY");
        saved.setAnomalyScore(-0.0016);
        sensorRepository.save(saved);

        Sensor reloaded = reload(saved.getId());
        assertThat(reloaded.getAiPrediction()).isEqualTo("ANOMALY");
        assertThat(reloaded.getAnomalyScore()).isEqualTo(-0.0016);
        assertThat(reloaded.getRecordedAt()).isEqualTo(original);
    }

    @Test
    @DisplayName("rows stored before the column existed keep a null recordedAt")
    void legacyRowsStayNull() {
        Long legacyId = insertLegacyRow(transformer, 65.5);

        assertThat(reload(legacyId).getRecordedAt()).isNull();
    }

    @Test
    @DisplayName("findLatestPerAsset returns the highest-id reading of each asset")
    void latestPerAsset() {
        insertLegacyRow(transformer, 65.5);
        sensorRepository.save(reading(transformer, 70.0));
        Sensor latestTransformer = sensorRepository.save(reading(transformer, 85.0));
        Sensor latestMotor = sensorRepository.save(reading(motor, 72.0));
        Sensor orphan = new Sensor();
        orphan.setTemperature(50.0);
        sensorRepository.save(orphan);
        entityManager.flush();

        List<Sensor> latest = sensorRepository.findLatestPerAsset();

        assertThat(latest).extracting(Sensor::getId)
                .containsExactly(latestTransformer.getId(), latestMotor.getId());
    }

    @Test
    @DisplayName("history is limited to the newest readings and returned oldest first")
    void historyOrderAndLimit() {
        Long legacy = insertLegacyRow(transformer, 65.5);
        Long first = sensorRepository.save(reading(transformer, 70.0)).getId();
        Long second = sensorRepository.save(reading(transformer, 75.0)).getId();
        Long third = sensorRepository.save(reading(transformer, 85.0)).getId();
        sensorRepository.save(reading(motor, 72.0));
        entityManager.flush();

        assertThat(historyService.getHistory(transformer.getId(), 50).orElseThrow())
                .extracting(Sensor::getId).containsExactly(legacy, first, second, third);
        assertThat(historyService.getHistory(transformer.getId(), 2).orElseThrow())
                .extracting(Sensor::getId).containsExactly(second, third);
        assertThat(sensorRepository.findByAsset_IdOrderByIdDesc(transformer.getId(), PageRequest.of(0, 2)))
                .extracting(Sensor::getId).containsExactly(third, second);
    }

    @Test
    @DisplayName("history keeps legacy rows with a null timestamp alongside new ones")
    void historyMixesLegacyAndNewRows() {
        insertLegacyRow(transformer, 65.5);
        sensorRepository.save(reading(transformer, 85.0));
        entityManager.flush();
        entityManager.clear();

        List<Sensor> history = historyService.getHistory(transformer.getId(), 50).orElseThrow();

        assertThat(history).extracting(Sensor::getTemperature).containsExactly(65.5, 85.0);
        assertThat(history.get(0).getRecordedAt()).isNull();
        assertThat(history.get(1).getRecordedAt()).isNotNull();
    }

    @Test
    @DisplayName("an asset without readings has an empty history; an unknown asset has none")
    void emptyAndUnknownAssets() {
        assertThat(historyService.getHistory(motor.getId(), 50).orElseThrow()).isEmpty();
        assertThat(historyService.getHistory(999_999L, 50)).isEmpty();
    }

    @Test
    @DisplayName("limits outside 1..500 are rejected")
    void limitValidation() {
        assertThatThrownBy(() -> historyService.getHistory(transformer.getId(), 0))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> historyService.getHistory(transformer.getId(), 501))
                .isInstanceOf(IllegalArgumentException.class);
        assertThat(historyService.getHistory(transformer.getId(), 500)).isPresent();
    }
}
