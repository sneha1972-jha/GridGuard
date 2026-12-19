package com.gridguard.backend.ai;

import org.springframework.http.HttpStatus;

/**
 * The ML service could not produce a prediction: 503 when it is unreachable or
 * too slow, 502 when it answered with an error or an unusable body.
 */
public class AiServiceException extends RuntimeException {

    private final HttpStatus status;

    public AiServiceException(HttpStatus status, String message, Throwable cause) {
        super(message, cause);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
