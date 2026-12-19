package com.gridguard.backend.ai;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ai")
public class AiPredictionController {

    private final AiPredictionService aiPredictionService;

    public AiPredictionController(AiPredictionService aiPredictionService) {
        this.aiPredictionService = aiPredictionService;
    }

    // 400 for invalid input; 503/502 (AiServiceException) when the ML service fails.
    @PostMapping("/predict")
    public AiPredictionResponse predict(@Valid @RequestBody AiPredictionRequest request) {
        return aiPredictionService.predict(request);
    }
}
