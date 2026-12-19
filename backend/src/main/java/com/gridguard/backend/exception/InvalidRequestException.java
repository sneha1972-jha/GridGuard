package com.gridguard.backend.exception;

/** A request value failed a business rule check. Mapped to HTTP 400. */
public class InvalidRequestException extends RuntimeException {

    public InvalidRequestException(String message) {
        super(message);
    }
}
