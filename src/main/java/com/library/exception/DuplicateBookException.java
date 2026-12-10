package com.library.exception;

/**
 * Thrown when attempting to register a book whose normalized ISBN already exists in the catalog.
 */
public class DuplicateBookException extends LibraryException {

    private final String isbn;

    public DuplicateBookException(String isbn) {
        super(String.format("A book with ISBN '%s' already exists in the catalog.", isbn));
        this.isbn = isbn;
    }

    public String getIsbn() {
        return isbn;
    }
}
