package com.gridguard.backend.service;

import com.gridguard.backend.exception.ConflictException;
import com.gridguard.backend.exception.ResourceNotFoundException;
import com.gridguard.backend.model.Asset;
import com.gridguard.backend.repository.AlertRepository;
import com.gridguard.backend.repository.AssetRepository;
import com.gridguard.backend.repository.MaintenanceRepository;
import com.gridguard.backend.repository.SensorRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class AssetService {

    private final AssetRepository assetRepository;
    private final SensorRepository sensorRepository;
    private final AlertRepository alertRepository;
    private final MaintenanceRepository maintenanceRepository;

    public AssetService(AssetRepository assetRepository,
                        SensorRepository sensorRepository,
                        AlertRepository alertRepository,
                        MaintenanceRepository maintenanceRepository) {
        this.assetRepository = assetRepository;
        this.sensorRepository = sensorRepository;
        this.alertRepository = alertRepository;
        this.maintenanceRepository = maintenanceRepository;
    }

    public List<Asset> getAllAssets() {
        return assetRepository.findAll();
    }

    public Optional<Asset> getAssetById(Long id) {
        return assetRepository.findById(id);
    }

    public Asset addAsset(Asset asset) {
        // Asset ids stay writable in JSON because readings and maintenance
        // records reference assets as {"asset":{"id":..}}. A create must never
        // turn into an update of an existing asset, so the id is dropped here.
        asset.setId(null);
        return assetRepository.save(asset);
    }

    public Optional<Asset> updateAsset(Long id, Asset updatedAsset) {
        return assetRepository.findById(id).map(asset -> {
            asset.setName(updatedAsset.getName());
            asset.setType(updatedAsset.getType());
            asset.setLocation(updatedAsset.getLocation());
            asset.setStatus(updatedAsset.getStatus());
            return assetRepository.save(asset);
        });
    }

    /**
     * Deletes an asset only when nothing refers to it. Linked readings, alerts
     * and maintenance records are history and are never deleted implicitly.
     */
    public void deleteAsset(Long id) {
        if (!assetRepository.existsById(id)) {
            throw new ResourceNotFoundException("Asset", id);
        }
        long readings = sensorRepository.countByAsset_Id(id);
        long alerts = alertRepository.countByAsset_Id(id);
        long maintenance = maintenanceRepository.countByAsset_Id(id);
        if (readings + alerts + maintenance > 0) {
            throw new ConflictException(String.format(
                    "Asset %d cannot be deleted because it still has %d sensor reading(s), "
                            + "%d alert(s) and %d maintenance record(s)",
                    id, readings, alerts, maintenance));
        }
        assetRepository.deleteById(id);
    }
}
