package com.gridguard.backend.controller;

import com.gridguard.backend.exception.ResourceNotFoundException;
import com.gridguard.backend.model.Asset;
import com.gridguard.backend.service.AssetService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/assets")
public class AssetController {

    private final AssetService assetService;

    public AssetController(AssetService assetService) {
        this.assetService = assetService;
    }

    @GetMapping
    public List<Asset> getAllAssets() {
        return assetService.getAllAssets();
    }

    @GetMapping("/{id}")
    public Asset getAssetById(@PathVariable Long id) {
        return assetService.getAssetById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Asset", id));
    }

    @PostMapping
    public Asset addAsset(@Valid @RequestBody Asset asset) {
        return assetService.addAsset(asset);
    }

    @PutMapping("/{id}")
    public Asset updateAsset(@PathVariable Long id, @Valid @RequestBody Asset asset) {
        return assetService.updateAsset(id, asset)
                .orElseThrow(() -> new ResourceNotFoundException("Asset", id));
    }

    // 204 when deleted, 404 when missing, 409 while readings/alerts/maintenance refer to it.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAsset(@PathVariable Long id) {
        assetService.deleteAsset(id);
        return ResponseEntity.noContent().build();
    }
}
