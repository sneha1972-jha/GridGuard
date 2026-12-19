package com.gridguard.backend.ai;

import org.springframework.http.HttpStatus;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.io.IOException;
import java.net.http.HttpClient;

/** Client for the FastAPI ML service. Every failure surfaces as an AiServiceException. */
@Service
public class AiPredictionService {

    private final RestClient restClient;

    public AiPredictionService(RestClient.Builder builder, MlServiceProperties properties) {
        // java.net.http client: honours both timeouts and never retries a POST.
        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(properties.connectTimeout())
                .build();
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(properties.readTimeout());

        this.restClient = builder.clone()
                .baseUrl(properties.baseUrl())
                .requestFactory(requestFactory)
                .build();
    }

    public AiPredictionResponse predict(AiPredictionRequest request) {
        AiPredictionResponse response;
        try {
            response = restClient.post()
                    .uri("/predict")
                    .body(request)
                    .retrieve()
                    .body(AiPredictionResponse.class);
        } catch (RestClientResponseException ex) {
            throw new AiServiceException(HttpStatus.BAD_GATEWAY,
                    "AI service returned HTTP " + ex.getStatusCode().value(), ex);
        } catch (RestClientException ex) {
            if (hasIoCause(ex)) {
                // Connection refused, connect timeout or read timeout.
                throw new AiServiceException(HttpStatus.SERVICE_UNAVAILABLE,
                        "AI service is unavailable or did not respond in time", ex);
            }
            throw new AiServiceException(HttpStatus.BAD_GATEWAY,
                    "AI service returned an unreadable response", ex);
        }
        if (response == null || response.prediction() == null) {
            throw new AiServiceException(HttpStatus.BAD_GATEWAY,
                    "AI service returned an empty response", null);
        }
        return response;
    }

    private static boolean hasIoCause(Throwable ex) {
        for (Throwable cause = ex; cause != null; cause = cause.getCause()) {
            if (cause instanceof IOException) {
                return true;
            }
        }
        return false;
    }
}
