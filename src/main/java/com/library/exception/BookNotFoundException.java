package com.library.exception;

/**
 * Thrown when a requested book cannot be located in the catalog by its ISBN.
 */
public class BookNotFoundException extends LibraryException {

    private final String isbn;

    public BookNotFoundException(String isbn) {
        super(String.format("No book found in the catalog with ISBN '%s'.", isbn));
        this.isbn = isbn;
    }

    public String getIsbn() {
        return isbn;
    }
}
