package com.library.runner;

import com.library.exception.LibraryException;
import com.library.exception.ValidationException;
import com.library.model.Book;
import com.library.service.LibraryCatalogService;
import com.library.validation.InputValidator;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.PrintStream;
import java.util.List;

/**
 * Interactive and batch catalog runner featuring non-crashing error handling.
 * All validation, domain, and unexpected runtime failures are caught per command,
 * logged via SLF4J + Logback, reported cleanly to the user, and never terminate the session.
 */
public class CatalogRunner {

    private static final Logger log = LoggerFactory.getLogger(CatalogRunner.class);

    private final LibraryCatalogService catalogService;
    private final PrintStream out;

    public CatalogRunner(LibraryCatalogService catalogService, PrintStream out) {
        this.catalogService = catalogService;
        this.out = out;
    }

    public void runInteractive(BufferedReader reader) throws IOException {
        runInteractive(reader, true, Integer.MAX_VALUE);
    }

    public void runInteractive(BufferedReader reader, boolean seedDefaults, int maxCommands) throws IOException {
        printBanner();
        if (seedDefaults) {
            seedDefaultCatalogIfEmpty();
        }

        int processed = 0;
        while (processed < maxCommands) {
            out.print("library> ");
            String line = reader.readLine();
            if (line == null) {
                log.info("Input stream closed; shutting down catalog runner cleanly.");
                break;
            }

            String trimmed = line.trim();
            if (trimmed.isEmpty()) {
                continue;
            }

            if (trimmed.equalsIgnoreCase("EXIT") || trimmed.equalsIgnoreCase("QUIT")) {
                log.info("User requested catalog session exit.");
                out.println("Goodbye. Session logs saved to logs/library-app.log.");
                break;
            }

            processCommandSafely(trimmed);
            processed++;
        }

        if (processed >= maxCommands) {
            log.info("Reached configured session limit of {} command(s); exiting cleanly.", maxCommands);
            out.printf("Session limit reached (%d command(s)). Exiting cleanly.%n", maxCommands);
        }
    }

    public void seedDefaultCatalog() {
        seedDefaultCatalogIfEmpty();
    }

    public void runDemoBatch() {
        log.info("Starting non-crashing batch demo sequence.");
        out.println("=== Library Catalog Non-Crashing Batch Demo ===");

        List<String> demoCommands = List.of(
                "ADD | 978-0-13-468599-1 | Effective Java | Joshua Bloch | 2018 | 3",
                "ADD | 978-0-596-00920-5 | Head First Design Patterns | Eric Freeman | 2004 | 2",
                "ADD | invalid-isbn | Broken Book | Nobody | 2020 | 1",
                "ADD | 978-0-13-468599-1 | Duplicate Effective Java | Joshua Bloch | 2018 | 1",
                "ADD | 978-0-13-235088-4 | Clean Code | Robert C. Martin | 3099 | 2",
                "BORROW | 978-0-13-468599-1",
                "BORROW | 978-0-13-999999-4",
                "RETURN | 978-0-13-468599-1",
                "SEARCH | Java",
                "LIST"
        );

        for (String command : demoCommands) {
            out.println("\n> " + command);
            processCommandSafely(command);
        }

        log.info("Completed batch demo sequence safely with {} cataloged book(s).", catalogService.size());
    }

    /**
     * Executes a single command inside a resilient try/catch boundary so bad input,
     * domain conflicts, or unexpected runtime faults never crash the runner.
     *
     * @return true if the command succeeded, false if a recoverable error was caught and logged.
     */
    public boolean processCommandSafely(String rawCommand) {
        try {
            executeCommand(rawCommand);
            return true;
        } catch (ValidationException ex) {
            log.warn("Validation rejected command [{}]: field='{}', reason='{}'",
                    rawCommand, ex.getField(), ex.getMessage());
            out.println("[VALIDATION ERROR] " + ex.getMessage());
            return false;
        } catch (LibraryException ex) {
            log.warn("Domain rule prevented command [{}]: {}", rawCommand, ex.getMessage());
            out.println("[CATALOG ERROR] " + ex.getMessage());
            return false;
        } catch (RuntimeException ex) {
            log.error("Unexpected runtime error while executing command [{}]; recovering safely.", rawCommand, ex);
            out.println("[UNEXPECTED ERROR] Could not complete command due to an internal error ("
                    + ex.getClass().getSimpleName() + "). The catalog remains active and safe.");
            return false;
        }
    }

    private void executeCommand(String rawCommand) {
        if (rawCommand == null || rawCommand.isBlank()) {
            throw new ValidationException("command", "Command must not be blank. Type HELP for usage.");
        }

        String[] parts = rawCommand.split("\\|", -1);
        String action = parts[0].trim().toUpperCase();

        switch (action) {
            case "HELP" -> printHelp();
            case "LIST" -> handleList();
            case "ADD" -> handleAdd(parts);
            case "BORROW" -> handleBorrow(parts);
            case "RETURN" -> handleReturn(parts);
            case "FIND" -> handleFind(parts);
            case "SEARCH" -> handleSearch(parts);
            case "DEMO" -> runDemoBatch();
            default -> throw new ValidationException(
                    "command",
                    String.format("Unknown command '%s'. Supported commands: ADD, BORROW, RETURN, FIND, SEARCH, LIST, DEMO, HELP, EXIT.", action)
            );
        }
    }

    private void handleAdd(String[] parts) {
        if (parts.length != 6) {
            throw new ValidationException(
                    "ADD",
                    "Expected 6 pipe-delimited segments: ADD | <ISBN> | <Title> | <Author> | <Year> | <Copies>"
            );
        }
        String isbn = parts[1].trim();
        String title = parts[2].trim();
        String author = parts[3].trim();
        int year = InputValidator.parseAndValidateYear(parts[4]);
        int copies = InputValidator.parseAndValidateCopies(parts[5]);

        Book added = catalogService.addBook(isbn, title, author, year, copies);
        out.println("[OK] Added: " + added);
    }

    private void handleBorrow(String[] parts) {
        if (parts.length != 2) {
            throw new ValidationException("BORROW", "Expected format: BORROW | <ISBN>");
        }
        Book borrowed = catalogService.borrowBook(parts[1].trim());
        out.println("[OK] Checked out: " + borrowed);
    }

    private void handleReturn(String[] parts) {
        if (parts.length != 2) {
            throw new ValidationException("RETURN", "Expected format: RETURN | <ISBN>");
        }
        Book returned = catalogService.returnBook(parts[1].trim());
        out.println("[OK] Returned: " + returned);
    }

    private void handleFind(String[] parts) {
        if (parts.length != 2) {
            throw new ValidationException("FIND", "Expected format: FIND | <ISBN>");
        }
        Book found = catalogService.findByIsbn(parts[1].trim());
        out.println("[FOUND] " + found);
    }

    private void handleSearch(String[] parts) {
        if (parts.length != 2) {
            throw new ValidationException("SEARCH", "Expected format: SEARCH | <Query>");
        }
        List<Book> matches = catalogService.searchByQuery(parts[1]);
        if (matches.isEmpty()) {
            out.println("No books matched query '" + parts[1].trim() + "'.");
            return;
        }
        out.printf("Matched %d book(s):%n", matches.size());
        for (Book book : matches) {
            out.println("  - " + book);
        }
    }

    private void handleList() {
        List<Book> books = catalogService.listAllBooks();
        if (books.isEmpty()) {
            out.println("Catalog is currently empty. Use ADD or DEMO to populate entries.");
            return;
        }
        out.printf("Catalog (%d title(s)):%n", books.size());
        for (Book book : books) {
            out.println("  - " + book);
        }
    }

    private void seedDefaultCatalogIfEmpty() {
        if (catalogService.size() > 0) {
            return;
        }
        catalogService.addBook("978-0-13-468599-1", "Effective Java", "Joshua Bloch", 2018, 3);
        catalogService.addBook("978-0-13-235088-4", "Clean Code", "Robert C. Martin", 2008, 2);
        catalogService.addBook("978-0-201-63361-0", "Design Patterns", "Erich Gamma et al.", 1994, 2);
    }

    private void printBanner() {
        out.println("============================================================");
        out.println("  Library Management System — Interactive Catalog Runner");
        out.println("  Type HELP for command syntax, or EXIT to quit.");
        out.println("============================================================");
    }

    private void printHelp() {
        out.println("Commands:");
        out.println("  ADD    | <ISBN> | <Title> | <Author> | <Year> | <Copies>");
        out.println("  BORROW | <ISBN>");
        out.println("  RETURN | <ISBN>");
        out.println("  FIND   | <ISBN>");
        out.println("  SEARCH | <Keyword>");
        out.println("  LIST");
        out.println("  DEMO");
        out.println("  EXIT");
    }
}
