package com.library;

import com.library.cli.CliArgumentParser;
import com.library.cli.CliArgumentParser.ParsedArgs;
import com.library.cli.CliArgumentParser.RunMode;
import com.library.exception.ValidationException;
import com.library.runner.CatalogRunner;
import com.library.service.LibraryCatalogService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;

/**
 * Main entry point for the Library Management System.
 * Parses and validates CLI arguments upfront and recovers cleanly from
 * missing, malformed, out-of-range, or unexpected runtime failures without crashing.
 */
public final class LibraryAppMain {

    private static final Logger log = LoggerFactory.getLogger(LibraryAppMain.class);

    private LibraryAppMain() {
    }

    public static void main(String[] args) {
        LibraryCatalogService catalogService = new LibraryCatalogService();
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(System.in, StandardCharsets.UTF_8))) {
            run(args, catalogService, reader, System.out);
        } catch (IOException ex) {
            log.error("Fatal I/O error while closing console input stream.", ex);
        }
    }

    /**
     * Testable entry-point execution method that catches all CLI validation, I/O,
     * and unexpected runtime issues, logs them via SLF4J, and returns a status code
     * without terminating the JVM.
     *
     * @return 0 when execution completed cleanly, 1 when invalid arguments or command/runtime errors occurred.
     */
    public static int run(
            String[] args,
            LibraryCatalogService catalogService,
            BufferedReader reader,
            PrintStream out
    ) {
        int argCount = (args == null) ? 0 : args.length;
        log.info("Starting Library Management System (argsCount={})", argCount);

        ParsedArgs parsed;
        try {
            parsed = CliArgumentParser.parse(args);
        } catch (ValidationException ex) {
            log.warn("Invalid command-line arguments: field='{}', reason='{}'", ex.getField(), ex.getMessage());
            out.println("[ARGUMENT ERROR] " + ex.getMessage());
            out.println(CliArgumentParser.usageText());
            return 1;
        }

        if (parsed.mode() == RunMode.HELP) {
            out.println(CliArgumentParser.usageText());
            log.info("Printed CLI usage summary and exited cleanly.");
            return 0;
        }

        CatalogRunner runner = new CatalogRunner(catalogService, out);

        try {
            switch (parsed.mode()) {
                case DEMO -> runner.runDemoBatch();
                case COMMAND -> {
                    if (parsed.seedDefaults()) {
                        runner.seedDefaultCatalog();
                    }
                    boolean ok = runner.processCommandSafely(parsed.singleCommand());
                    log.info("Completed single-command CLI execution (success={}).", ok);
                    return ok ? 0 : 1;
                }
                case INTERACTIVE -> runner.runInteractive(reader, parsed.seedDefaults(), parsed.maxCommands());
                case HELP -> out.println(CliArgumentParser.usageText());
            }
            log.info("Library Management System exited cleanly.");
            return 0;
        } catch (IOException ex) {
            log.error("I/O error while reading console input; exiting safely.", ex);
            out.println("[I/O ERROR] Unable to read input stream: " + ex.getMessage());
            return 1;
        } catch (RuntimeException ex) {
            log.error("Unexpected top-level failure prevented application continuation; recovering safely.", ex);
            out.println("[UNEXPECTED ERROR] Check logs/library-app.log for details.");
            return 1;
        }
    }
}
