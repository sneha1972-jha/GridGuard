package com.gridguard.backend.exception;

/** The request is valid but conflicts with the current state. Mapped to HTTP 409. */
public class ConflictException extends RuntimeException {

    public ConflictException(String message) {
        super(message);
    }
}
