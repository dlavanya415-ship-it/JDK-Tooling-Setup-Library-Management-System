package com.library.cli;

import com.library.cli.CliArgumentParser.ParsedArgs;
import com.library.cli.CliArgumentParser.RunMode;
import com.library.exception.ValidationException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CliArgumentParserTest {

    @Test
    @DisplayName("Empty arguments resolve to interactive mode with seeded defaults")
    void defaultsWhenNoArgsProvided() {
        ParsedArgs parsed = CliArgumentParser.parse(new String[0]);

        assertEquals(RunMode.INTERACTIVE, parsed.mode());
        assertTrue(parsed.seedDefaults());
        assertEquals(CliArgumentParser.DEFAULT_MAX_COMMANDS, parsed.maxCommands());
        assertNull(parsed.singleCommand());
    }

    @Test
    @DisplayName("Valid --mode=command, --cmd, --seed=false, and --max-commands parse accurately")
    void parsesValidCommandAndOptions() {
        ParsedArgs parsed = CliArgumentParser.parse(new String[]{
                "--mode=command",
                "--cmd", "ADD | 978-0-596-00920-5 | Head First Design Patterns | Eric Freeman | 2004 | 2",
                "--seed=false",
                "--max-commands=25"
        });

        assertEquals(RunMode.COMMAND, parsed.mode());
        assertFalse(parsed.seedDefaults());
        assertEquals(25, parsed.maxCommands());
        assertEquals("ADD | 978-0-596-00920-5 | Head First Design Patterns | Eric Freeman | 2004 | 2",
                parsed.singleCommand());
    }

    @Test
    @DisplayName("Missing option values produce clear field-level validation errors")
    void rejectsMissingValues() {
        ValidationException missingCmd = assertThrows(
                ValidationException.class,
                () -> CliArgumentParser.parse(new String[]{"--cmd"})
        );
        assertEquals("--cmd", missingCmd.getField());
        assertTrue(missingCmd.getMessage().contains("Missing value for option '--cmd'"));

        ValidationException emptyMode = assertThrows(
                ValidationException.class,
                () -> CliArgumentParser.parse(new String[]{"--mode="})
        );
        assertEquals("--mode", emptyMode.getField());
        assertTrue(emptyMode.getMessage().contains("must include a value"));

        ValidationException modeWithoutCmd = assertThrows(
                ValidationException.class,
                () -> CliArgumentParser.parse(new String[]{"--mode=command"})
        );
        assertEquals("--cmd", modeWithoutCmd.getField());
        assertTrue(modeWithoutCmd.getMessage().contains("requires '--cmd=<command>'"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"--max-commands=0", "--max-commands=-10", "--max-commands=501"})
    @DisplayName("Out-of-range --max-commands fails with explicit boundary message")
    void rejectsOutOfRangeMaxCommands(String flag) {
        ValidationException ex = assertThrows(
                ValidationException.class,
                () -> CliArgumentParser.parse(new String[]{flag})
        );
        assertEquals("--max-commands", ex.getField());
        assertTrue(ex.getMessage().contains("between 1 and 500"));
    }

    @Test
    @DisplayName("Malformed types, conflicting modes, and unknown flags are rejected cleanly")
    void rejectsMalformedAndUnknownFlags() {
        ValidationException nonNumeric = assertThrows(
                ValidationException.class,
                () -> CliArgumentParser.parse(new String[]{"--max-commands=abc"})
        );
        assertTrue(nonNumeric.getMessage().contains("whole number"));

        ValidationException badBool = assertThrows(
                ValidationException.class,
                () -> CliArgumentParser.parse(new String[]{"--seed=maybe"})
        );
        assertTrue(badBool.getMessage().contains("Expected 'true' or 'false'"));

        ValidationException badMode = assertThrows(
                ValidationException.class,
                () -> CliArgumentParser.parse(new String[]{"--mode=batch"})
        );
        assertTrue(badMode.getMessage().contains("Expected one of: interactive, demo, command"));

        ValidationException conflict = assertThrows(
                ValidationException.class,
                () -> CliArgumentParser.parse(new String[]{"--demo", "--mode=interactive"})
        );
        assertTrue(conflict.getMessage().contains("Conflicting execution modes"));

        ValidationException unknown = assertThrows(
                ValidationException.class,
                () -> CliArgumentParser.parse(new String[]{"--unknown-flag"})
        );
        assertTrue(unknown.getMessage().contains("Unknown argument '--unknown-flag'"));
    }
}
