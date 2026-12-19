package com.gridguard.backend.exception;

import java.util.List;
import java.util.Locale;

/** Normalises a status parameter to upper case and checks it against the allowed values. */
public final class StatusValues {

    private StatusValues() {
    }

    public static String normalize(String raw, List<String> allowed) {
        String value = raw == null ? "" : raw.trim().toUpperCase(Locale.ROOT);
        if (!allowed.contains(value)) {
            throw new InvalidRequestException(
                    "status must be one of " + String.join(", ", allowed));
        }
        return value;
    }
}
