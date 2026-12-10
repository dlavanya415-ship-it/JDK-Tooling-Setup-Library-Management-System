package com.library;

import ch.qos.logback.classic.Level;
import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import com.library.model.Book;
import com.library.service.LibraryCatalogService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.slf4j.LoggerFactory;

import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.io.StringReader;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class LibraryAppMainTest {

    private ListAppender<ILoggingEvent> logAppender;
    private Logger packageLogger;

    @BeforeEach
    void attachLogAppender() {
        packageLogger = (Logger) LoggerFactory.getLogger("com.library");
        logAppender = new ListAppender<>();
        logAppender.start();
        packageLogger.addAppender(logAppender);
    }

    @AfterEach
    void detachLogAppender() {
        packageLogger.detachAppender(logAppender);
    }

    @Test
    @DisplayName("Malformed or out-of-range CLI arguments log WARN via SLF4J and exit cleanly without crashing")
    void invalidArgumentsLogErrorAndDoNotCrash() {
        LibraryCatalogService service = new LibraryCatalogService();
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        PrintStream out = new PrintStream(buffer, true, StandardCharsets.UTF_8);

        int exitCode = LibraryAppMain.run(
                new String[]{"--max-commands=999"},
                service,
                new BufferedReader(new StringReader("")),
                out
        );

        String output = buffer.toString(StandardCharsets.UTF_8);
        assertEquals(1, exitCode);
        assertTrue(output.contains("[ARGUMENT ERROR]"));
        assertTrue(output.contains("between 1 and 500"));
        assertTrue(output.contains("Usage: LibraryAppMain"));

        boolean loggedWarning = logAppender.list.stream()
                .anyMatch(e -> e.getLevel() == Level.WARN
                        && e.getFormattedMessage().contains("Invalid command-line arguments"));
        assertTrue(loggedWarning, "Expected SLF4J WARN event for invalid CLI arguments");
    }

    @Test
    @DisplayName("Single-command CLI mode updates the catalog and logs INFO audit entries")
    void singleCommandUpdatesCatalogAndLogsInfo() {
        LibraryCatalogService service = new LibraryCatalogService();
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        PrintStream out = new PrintStream(buffer, true, StandardCharsets.UTF_8);

        int exitCode = LibraryAppMain.run(
                new String[]{
                        "--seed=false",
                        "--cmd=ADD | 978-0-596-00920-5 | Head First Design Patterns | Eric Freeman | 2004 | 2"
                },
                service,
                new BufferedReader(new StringReader("")),
                out
        );

        assertEquals(0, exitCode);
        assertEquals(1, service.size());
        Book added = service.findByIsbn("9780596009205");
        assertEquals("Head First Design Patterns", added.getTitle());

        boolean loggedAdded = logAppender.list.stream()
                .anyMatch(e -> e.getLevel() == Level.INFO
                        && e.getFormattedMessage().contains("Added book to catalog"));
        assertTrue(loggedAdded, "Expected SLF4J INFO log entry for added book");
    }

    @Test
    @DisplayName("Interactive session respects --max-commands limit and updates catalog safely")
    void interactiveSessionEnforcesMaxCommandsLimit() {
        LibraryCatalogService service = new LibraryCatalogService();
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        PrintStream out = new PrintStream(buffer, true, StandardCharsets.UTF_8);
        String input = String.join("\n",
                "ADD | 978-0-596-00920-5 | Head First Design Patterns | Eric Freeman | 2004 | 2",
                "BORROW | 978-0-596-00920-5",
                "BORROW | 978-0-596-00920-5"
        );

        int exitCode = LibraryAppMain.run(
                new String[]{"--seed=false", "--max-commands=2"},
                service,
                new BufferedReader(new StringReader(input)),
                out
        );

        String output = buffer.toString(StandardCharsets.UTF_8);
        assertEquals(0, exitCode);
        assertEquals(1, service.findByIsbn("9780596009205").getAvailableCopies());
        assertTrue(output.contains("Session limit reached (2 command(s))"));
    }
}
