package com.library.exception;

/**
 * Thrown when user-supplied input fails strict upfront validation.
 * Carries the offending field name alongside a clear, actionable message.
 */
public class ValidationException extends LibraryException {

    private final String field;

    public ValidationException(String field, String message) {
        super(String.format("Validation error on '%s': %s", field, message));
        this.field = field;
    }

    public String getField() {
        return field;
    }
}
