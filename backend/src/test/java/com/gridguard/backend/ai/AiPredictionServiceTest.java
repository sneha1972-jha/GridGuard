package com.gridguard.backend.ai;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.client.RestClient;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Exercises the real HTTP client against a throw-away JDK HTTP server on a
 * random local port: timeouts, connection failures and bad responses.
 * The FastAPI service on port 8000 is never contacted.
 */
class AiPredictionServiceTest {

    private static final AiPredictionRequest REQUEST = new AiPredictionRequest(55.0, 2.0, 100.0);
    private static final String VALID_BODY = """
            {"temperature":55.0,"vibration":2.0,"pressure":100.0,"prediction":"NORMAL","anomaly_score":0.1959}""";

    private HttpServer server;
    private final AtomicReference<String> receivedBody = new AtomicReference<>();

    @BeforeEach
    void startServer() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.setExecutor(Executors.newCachedThreadPool());
        server.start();
    }

    @AfterEach
    void stopServer() {
        server.stop(0);
    }

    private void respond(int status, String contentType, String body, long delayMillis) {
        server.createContext("/predict", exchange -> {
            receivedBody.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            try {
                Thread.sleep(delayMillis);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
            if (contentType != null) {
                exchange.getResponseHeaders().add("Content-Type", contentType);
            }
            exchange.sendResponseHeaders(status, bytes.length == 0 ? -1 : bytes.length);
            if (bytes.length > 0) {
                try (OutputStream out = exchange.getResponseBody()) {
                    out.write(bytes);
                }
            }
            exchange.close();
        });
    }

    private AiPredictionService client(String baseUrl, long readTimeoutMillis) {
        return new AiPredictionService(RestClient.builder(), new MlServiceProperties(
                baseUrl, Duration.ofMillis(500), Duration.ofMillis(readTimeoutMillis)));
    }

    private String baseUrl() {
        return "http://127.0.0.1:" + server.getAddress().getPort();
    }

    @Test
    @DisplayName("a valid response is returned and the request uses the configured URL")
    void success() {
        respond(200, "application/json", VALID_BODY, 0);

        AiPredictionResponse response = client(baseUrl(), 2000).predict(REQUEST);

        assertThat(response.prediction()).isEqualTo("NORMAL");
        assertThat(response.anomaly_score()).isEqualTo(0.1959);
        assertThat(receivedBody.get()).contains("\"temperature\":55.0", "\"pressure\":100.0");
    }

    @Test
    @DisplayName("a slow ML service fails with 503 after the read timeout instead of hanging")
    void readTimeout() {
        respond(200, "application/json", VALID_BODY, 3000);
        AiPredictionService service = client(baseUrl(), 300);

        long start = System.nanoTime();
        assertThatThrownBy(() -> service.predict(REQUEST))
                .isInstanceOfSatisfying(AiServiceException.class,
                        ex -> assertThat(ex.getStatus()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE))
                .hasMessage("AI service is unavailable or did not respond in time");
        assertThat(Duration.ofNanos(System.nanoTime() - start)).isLessThan(Duration.ofMillis(2500));
    }

    @Test
    @DisplayName("a refused connection fails with 503")
    void connectionRefused() {
        String url = baseUrl();
        server.stop(0);

        assertThatThrownBy(() -> client(url, 1000).predict(REQUEST))
                .isInstanceOfSatisfying(AiServiceException.class,
                        ex -> assertThat(ex.getStatus()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE));
    }

    @Test
    @DisplayName("an HTTP error from the ML service fails with 502")
    void httpError() {
        respond(500, "application/json", "{\"detail\":\"boom\"}", 0);

        assertThatThrownBy(() -> client(baseUrl(), 1000).predict(REQUEST))
                .isInstanceOfSatisfying(AiServiceException.class,
                        ex -> assertThat(ex.getStatus()).isEqualTo(HttpStatus.BAD_GATEWAY))
                .hasMessage("AI service returned HTTP 500");
    }

    @Test
    @DisplayName("an empty body fails with 502")
    void emptyBody() {
        respond(200, "application/json", "", 0);

        assertThatThrownBy(() -> client(baseUrl(), 1000).predict(REQUEST))
                .isInstanceOfSatisfying(AiServiceException.class,
                        ex -> assertThat(ex.getStatus()).isEqualTo(HttpStatus.BAD_GATEWAY));
    }

    @Test
    @DisplayName("an unreadable body fails with 502")
    void malformedBody() {
        respond(200, "application/json", "{not json", 0);

        assertThatThrownBy(() -> client(baseUrl(), 1000).predict(REQUEST))
                .isInstanceOfSatisfying(AiServiceException.class,
                        ex -> assertThat(ex.getStatus()).isEqualTo(HttpStatus.BAD_GATEWAY));
    }

    @Test
    @DisplayName("a response without a prediction fails with 502")
    void missingPrediction() {
        respond(200, "application/json",
                "{\"temperature\":55.0,\"vibration\":2.0,\"pressure\":100.0,\"anomaly_score\":0.1}", 0);

        assertThatThrownBy(() -> client(baseUrl(), 1000).predict(REQUEST))
                .isInstanceOfSatisfying(AiServiceException.class,
                        ex -> assertThat(ex.getStatus()).isEqualTo(HttpStatus.BAD_GATEWAY))
                .hasMessage("AI service returned an empty response");
    }
}
