
package com.gridguard.backend.service;

import com.gridguard.backend.model.Asset;
import com.gridguard.backend.repository.AssetRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class AssetService {

    private final AssetRepository assetRepository;

    public AssetService(AssetRepository assetRepository) {
        this.assetRepository = assetRepository;
    }

    public List<Asset> getAllAssets() {
        return assetRepository.findAll();
    }

    public Optional<Asset> getAssetById(Long id) {
        return assetRepository.findById(id);
    }

    public Asset addAsset(Asset asset) {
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

    public boolean deleteAsset(Long id) {
        if (!assetRepository.existsById(id)) {
            return false;
        }
        assetRepository.deleteById(id);
        return true;
    }
}

