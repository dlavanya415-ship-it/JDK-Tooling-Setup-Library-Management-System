package com.library.exception;

/**
 * Thrown when a borrow or return operation violates copy-count invariants.
 */
public class NoCopiesAvailableException extends LibraryException {

    public NoCopiesAvailableException(String message) {
        super(message);
    }
}
