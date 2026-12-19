package com.gridguard.backend.health;

import com.gridguard.backend.exception.ResourceNotFoundException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Read-only health assessments. "/health" is a literal path, so it takes precedence over /{id}. */
@RestController
@RequestMapping("/api/assets")
public class AssetHealthController {

    private final AssetHealthService assetHealthService;

    public AssetHealthController(AssetHealthService assetHealthService) {
        this.assetHealthService = assetHealthService;
    }

    @GetMapping("/health")
    public List<AssetHealthResponse> getAllAssetHealth() {
        return assetHealthService.assessAll();
    }

    @GetMapping("/{id}/health")
    public AssetHealthResponse getAssetHealth(@PathVariable Long id) {
        return assetHealthService.assess(id)
                .orElseThrow(() -> new ResourceNotFoundException("Asset", id));
    }
}
