package com.library.runner;

import com.library.model.Book;
import com.library.service.LibraryCatalogService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.PrintStream;
import java.io.StringReader;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CatalogRunnerTest {

    @Test
    @DisplayName("Runner catches validation and duplicate errors without crashing and continues safely")
    void continuesSafelyAfterValidationAndDuplicateErrors() throws IOException {
        LibraryCatalogService service = new LibraryCatalogService();
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        CatalogRunner runner = new CatalogRunner(service, new PrintStream(buffer, true, StandardCharsets.UTF_8));

        String script = String.join("\n",
                "ADD | bad-isbn | Invalid Book | Author | 2020 | 1",
                "ADD | 978-0-13-468599-1 | Effective Java | Joshua Bloch | 2018 | 1",
                "ADD | 978-0-13-468599-1 | Effective Java Duplicate | Joshua Bloch | 2018 | 1",
                "UNKNOWN_CMD | test",
                "ADD | 978-0-596-00920-5 | Head First Design Patterns | Eric Freeman | 2004 | 2",
                "EXIT"
        );

        runner.runInteractive(new BufferedReader(new StringReader(script)));

        String output = buffer.toString(StandardCharsets.UTF_8);
        assertTrue(output.contains("[VALIDATION ERROR]"), "Expected validation error message in output");
        assertTrue(output.contains("[CATALOG ERROR]"), "Expected duplicate domain error message in output");
        assertTrue(output.contains("Unknown command 'UNKNOWN_CMD'"), "Expected unknown command message");
        assertTrue(output.contains("Head First Design Patterns"),
                "Runner must continue and process valid commands after earlier errors");
        assertTrue(output.contains("Goodbye"), "Expected clean EXIT termination");
        assertTrue(service.size() >= 4, "Seeded books plus newly added books should be preserved");
    }

    @Test
    @DisplayName("Runner catches unexpected RuntimeException from service layer and keeps running")
    void catchesUnexpectedRuntimeExceptionWithoutCrashing() {
        LibraryCatalogService faultyService = new LibraryCatalogService() {
            @Override
            public Book findByIsbn(String rawIsbn) {
                throw new IllegalStateException("Simulated database connection drop");
            }
        };

        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        CatalogRunner runner = new CatalogRunner(faultyService, new PrintStream(buffer, true, StandardCharsets.UTF_8));

        boolean failedSafely = runner.processCommandSafely("FIND | 978-0-13-468599-1");
        boolean subsequentOk = runner.processCommandSafely(
                "ADD | 978-0-13-468599-1 | Effective Java | Joshua Bloch | 2018 | 2"
        );

        String output = buffer.toString(StandardCharsets.UTF_8);
        assertFalse(failedSafely);
        assertTrue(subsequentOk);
        assertTrue(output.contains("[UNEXPECTED ERROR]"));
        assertTrue(output.contains("IllegalStateException"));
        assertEquals(1, faultyService.size());
    }
}
