package com.library.service;

import com.library.exception.BookNotFoundException;
import com.library.exception.DuplicateBookException;
import com.library.model.Book;
import com.library.validation.InputValidator;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Manages the in-memory library catalog with strict upfront validation,
 * domain invariant enforcement, and structured SLF4J audit logging.
 */
public class LibraryCatalogService {

    private static final Logger log = LoggerFactory.getLogger(LibraryCatalogService.class);

    private final Map<String, Book> catalog = new LinkedHashMap<>();

    public Book addBook(String rawIsbn, String rawTitle, String rawAuthor, int publicationYear, int totalCopies) {
        String isbn = InputValidator.validateAndNormalizeIsbn(rawIsbn);
        String title = InputValidator.validateTitle(rawTitle);
        String author = InputValidator.validateAuthor(rawAuthor);
        int validYear = InputValidator.validatePublicationYear(publicationYear);
        int validCopies = InputValidator.validateCopies(totalCopies);

        if (catalog.containsKey(isbn)) {
            log.warn("Rejected duplicate book registration for ISBN {}", isbn);
            throw new DuplicateBookException(isbn);
        }

        Book book = new Book(isbn, title, author, validYear, validCopies);
        catalog.put(isbn, book);
        log.info("Added book to catalog: isbn={}, title='{}', author='{}', year={}, copies={}",
                isbn, title, author, validYear, validCopies);
        return book;
    }

    public Book borrowBook(String rawIsbn) {
        String isbn = InputValidator.validateAndNormalizeIsbn(rawIsbn);
        Book book = getRequiredBook(isbn);
        book.borrowCopy();
        log.info("Checked out copy: isbn={}, title='{}', remainingAvailable={}/{}",
                isbn, book.getTitle(), book.getAvailableCopies(), book.getTotalCopies());
        return book;
    }

    public Book returnBook(String rawIsbn) {
        String isbn = InputValidator.validateAndNormalizeIsbn(rawIsbn);
        Book book = getRequiredBook(isbn);
        book.returnCopy();
        log.info("Returned copy: isbn={}, title='{}', available={}/{}",
                isbn, book.getTitle(), book.getAvailableCopies(), book.getTotalCopies());
        return book;
    }

    public Book findByIsbn(String rawIsbn) {
        String isbn = InputValidator.validateAndNormalizeIsbn(rawIsbn);
        return getRequiredBook(isbn);
    }

    public List<Book> searchByQuery(String rawQuery) {
        String query = InputValidator.validateSearchQuery(rawQuery).toLowerCase(Locale.ROOT);
        List<Book> matches = new ArrayList<>();
        for (Book book : catalog.values()) {
            if (book.getTitle().toLowerCase(Locale.ROOT).contains(query)
                    || book.getAuthor().toLowerCase(Locale.ROOT).contains(query)
                    || book.getIsbn().toLowerCase(Locale.ROOT).contains(query)) {
                matches.add(book);
            }
        }
        log.debug("Catalog search for '{}' returned {} match(es)", query, matches.size());
        return Collections.unmodifiableList(matches);
    }

    public List<Book> listAllBooks() {
        return List.copyOf(catalog.values());
    }

    public int size() {
        return catalog.size();
    }

    private Book getRequiredBook(String normalizedIsbn) {
        Book book = catalog.get(normalizedIsbn);
        if (book == null) {
            log.warn("Catalog lookup failed for missing ISBN {}", normalizedIsbn);
            throw new BookNotFoundException(normalizedIsbn);
        }
        return book;
    }
}
