package com.library.model;

import com.library.exception.NoCopiesAvailableException;

import java.util.Objects;

/**
 * Represents a cataloged library book and tracks total vs. available copy counts.
 */
public final class Book {

    private final String isbn;
    private final String title;
    private final String author;
    private final int publicationYear;
    private final int totalCopies;
    private int availableCopies;

    public Book(String isbn, String title, String author, int publicationYear, int totalCopies) {
        this.isbn = Objects.requireNonNull(isbn, "ISBN must not be null");
        this.title = Objects.requireNonNull(title, "Title must not be null");
        this.author = Objects.requireNonNull(author, "Author must not be null");
        this.publicationYear = publicationYear;
        this.totalCopies = totalCopies;
        this.availableCopies = totalCopies;
    }

    public String getIsbn() {
        return isbn;
    }

    public String getTitle() {
        return title;
    }

    public String getAuthor() {
        return author;
    }

    public int getPublicationYear() {
        return publicationYear;
    }

    public int getTotalCopies() {
        return totalCopies;
    }

    public int getAvailableCopies() {
        return availableCopies;
    }

    public boolean isAvailable() {
        return availableCopies > 0;
    }

    public void borrowCopy() {
        if (availableCopies <= 0) {
            throw new NoCopiesAvailableException(
                    String.format("All %d copies of '%s' (ISBN %s) are currently checked out.",
                            totalCopies, title, isbn));
        }
        availableCopies--;
    }

    public void returnCopy() {
        if (availableCopies >= totalCopies) {
            throw new NoCopiesAvailableException(
                    String.format("All %d copies of '%s' (ISBN %s) are already in the library.",
                            totalCopies, title, isbn));
        }
        availableCopies++;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Book book)) {
            return false;
        }
        return isbn.equals(book.isbn);
    }

    @Override
    public int hashCode() {
        return Objects.hash(isbn);
    }

    @Override
    public String toString() {
        return String.format("[%s] \"%s\" by %s (%d) — %d/%d available",
                isbn, title, author, publicationYear, availableCopies, totalCopies);
    }
}
