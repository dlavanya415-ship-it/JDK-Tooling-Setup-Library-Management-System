package com.library.service;

import com.library.exception.BookNotFoundException;
import com.library.exception.DuplicateBookException;
import com.library.exception.NoCopiesAvailableException;
import com.library.exception.ValidationException;
import com.library.model.Book;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class LibraryCatalogServiceTest {

    private LibraryCatalogService service;

    @BeforeEach
    void setUp() {
        service = new LibraryCatalogService();
    }

    @Test
    @DisplayName("Valid book entry is normalized, stored, and searchable")
    void addsAndFindsValidBook() {
        Book saved = service.addBook("978-0-13-468599-1", "  Effective Java ", " Joshua Bloch ", 2018, 2);

        assertEquals("9780134685991", saved.getIsbn());
        assertEquals("Effective Java", saved.getTitle());
        assertEquals("Joshua Bloch", saved.getAuthor());
        assertEquals(2, saved.getAvailableCopies());

        Book found = service.findByIsbn("9780134685991");
        assertEquals(saved, found);

        List<Book> searchResults = service.searchByQuery("bloch");
        assertEquals(1, searchResults.size());
        assertEquals("Effective Java", searchResults.get(0).getTitle());
    }

    @Test
    @DisplayName("Duplicate ISBN (even with different hyphen formatting) is rejected")
    void rejectsDuplicateBookIsbn() {
        service.addBook("978-0-13-468599-1", "Effective Java", "Joshua Bloch", 2018, 2);

        DuplicateBookException ex = assertThrows(
                DuplicateBookException.class,
                () -> service.addBook("9780134685991", "Effective Java 3rd Ed", "Joshua Bloch", 2018, 1)
        );
        assertTrue(ex.getMessage().contains("9780134685991"));
        assertTrue(ex.getMessage().contains("already exists"));
        assertEquals(1, service.size());
    }

    @Test
    @DisplayName("Invalid entry throws ValidationException before mutating catalog")
    void invalidEntryDoesNotMutateCatalog() {
        assertThrows(
                ValidationException.class,
                () -> service.addBook("978-0-13-468599-1", "", "Joshua Bloch", 2018, 2)
        );
        assertEquals(0, service.size());
    }

    @Test
    @DisplayName("Borrow and return lifecycle enforces copy availability limits")
    void borrowAndReturnLifecycle() {
        service.addBook("978-0-13-235088-4", "Clean Code", "Robert C. Martin", 2008, 1);

        Book borrowed = service.borrowBook("978-0-13-235088-4");
        assertEquals(0, borrowed.getAvailableCopies());
        assertFalse(borrowed.isAvailable());

        NoCopiesAvailableException emptyEx = assertThrows(
                NoCopiesAvailableException.class,
                () -> service.borrowBook("978-0-13-235088-4")
        );
        assertTrue(emptyEx.getMessage().contains("currently checked out"));

        Book returned = service.returnBook("978-0-13-235088-4");
        assertEquals(1, returned.getAvailableCopies());
        assertTrue(returned.isAvailable());

        assertThrows(
                NoCopiesAvailableException.class,
                () -> service.returnBook("978-0-13-235088-4")
        );
    }

    @Test
    @DisplayName("Looking up a nonexistent valid ISBN throws BookNotFoundException")
    void throwsBookNotFoundForMissingIsbn() {
        BookNotFoundException ex = assertThrows(
                BookNotFoundException.class,
                () -> service.findByIsbn("978-0-13-999999-4")
        );
        assertTrue(ex.getMessage().contains("9780139999994"));
    }
}
