
package com.gridguard.backend.ai;

import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class AiPredictionService {

    private final RestClient restClient;

    public AiPredictionService(RestClient.Builder builder) {
        this.restClient = builder
                .baseUrl("http://localhost:8000")
                .build();
    }

    public AiPredictionResponse predict(AiPredictionRequest request) {

        return restClient.post()
                .uri("/predict")
                .body(request)
                .retrieve()
                .body(AiPredictionResponse.class);
    }
}
