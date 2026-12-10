package com.library.cli;

import com.library.exception.ValidationException;

/**
 * Parses and strictly validates command-line arguments for {@link com.library.LibraryAppMain}.
 * Rejects missing values, malformed types, out-of-range numbers, and unknown flags
 * with clear, actionable {@link ValidationException} messages.
 */
public final class CliArgumentParser {

    public static final int MIN_MAX_COMMANDS = 1;
    public static final int MAX_MAX_COMMANDS = 500;
    public static final int DEFAULT_MAX_COMMANDS = 100;

    public enum RunMode {
        INTERACTIVE,
        DEMO,
        COMMAND,
        HELP
    }

    public record ParsedArgs(
            RunMode mode,
            boolean seedDefaults,
            int maxCommands,
            String singleCommand
    ) {
    }

    private CliArgumentParser() {
    }

    public static ParsedArgs parse(String[] args) {
        if (args == null || args.length == 0) {
            return new ParsedArgs(RunMode.INTERACTIVE, true, DEFAULT_MAX_COMMANDS, null);
        }

        RunMode mode = null;
        boolean seedDefaults = true;
        int maxCommands = DEFAULT_MAX_COMMANDS;
        String singleCommand = null;

        for (int i = 0; i < args.length; i++) {
            String token = args[i];
            if (token == null || token.isBlank()) {
                throw new ValidationException("args", "Blank command-line argument is not allowed.");
            }

            if ("--help".equalsIgnoreCase(token) || "-h".equalsIgnoreCase(token)) {
                return new ParsedArgs(RunMode.HELP, seedDefaults, maxCommands, null);
            }

            if ("--demo".equalsIgnoreCase(token)) {
                mode = assignMode(mode, RunMode.DEMO);
                continue;
            }

            if ("--interactive".equalsIgnoreCase(token)) {
                mode = assignMode(mode, RunMode.INTERACTIVE);
                continue;
            }

            if (token.startsWith("--mode")) {
                String value = extractFlagValue(token, args, i, "--mode");
                if (token.equals("--mode")) {
                    i++;
                }
                RunMode parsedMode = parseMode(value);
                mode = assignMode(mode, parsedMode);
                continue;
            }

            if (token.startsWith("--seed")) {
                String value = extractFlagValue(token, args, i, "--seed");
                if (token.equals("--seed")) {
                    i++;
                }
                seedDefaults = parseStrictBoolean(value, "--seed");
                continue;
            }

            if (token.startsWith("--max-commands")) {
                String value = extractFlagValue(token, args, i, "--max-commands");
                if (token.equals("--max-commands")) {
                    i++;
                }
                maxCommands = parseMaxCommands(value);
                continue;
            }

            if (token.startsWith("--cmd")) {
                String value = extractFlagValue(token, args, i, "--cmd");
                if (token.equals("--cmd")) {
                    i++;
                }
                if (value.isBlank()) {
                    throw new ValidationException("--cmd", "Option '--cmd' requires a non-blank catalog command.");
                }
                singleCommand = value.trim();
                mode = assignMode(mode, RunMode.COMMAND);
                continue;
            }

            throw new ValidationException(
                    "args",
                    String.format("Unknown argument '%s'. Supported flags: --demo, --interactive, --mode=<interactive|demo|command>, --cmd=<command>, --seed=<true|false>, --max-commands=<1..500>, --help.", token)
            );
        }

        RunMode resolvedMode = (mode != null) ? mode : RunMode.INTERACTIVE;
        if (resolvedMode == RunMode.COMMAND && (singleCommand == null || singleCommand.isBlank())) {
            throw new ValidationException(
                    "--cmd",
                    "Mode 'command' requires '--cmd=<command>' (for example: --mode=command --cmd=\"LIST\")."
            );
        }

        return new ParsedArgs(resolvedMode, seedDefaults, maxCommands, singleCommand);
    }

    private static RunMode assignMode(RunMode existing, RunMode next) {
        if (existing != null && existing != next) {
            throw new ValidationException(
                    "--mode",
                    String.format("Conflicting execution modes specified ('%s' and '%s'). Specify only one mode.",
                            existing.name().toLowerCase(), next.name().toLowerCase())
            );
        }
        return next;
    }

    private static String extractFlagValue(String token, String[] args, int index, String flagName) {
        if (token.equals(flagName)) {
            if (index + 1 >= args.length) {
                throw new ValidationException(flagName, String.format("Missing value for option '%s'.", flagName));
            }
            String next = args[index + 1];
            if (next == null || next.isBlank() || next.startsWith("--")) {
                throw new ValidationException(flagName, String.format("Missing value for option '%s'.", flagName));
            }
            return next;
        }
        if (token.startsWith(flagName + "=")) {
            String value = token.substring(flagName.length() + 1);
            if (value.isBlank()) {
                throw new ValidationException(flagName, String.format("Option '%s=' must include a value.", flagName));
            }
            return value;
        }
        throw new ValidationException(
                "args",
                String.format("Malformed option '%s'. Use '%s=<value>' or '%s <value>'.", token, flagName, flagName)
        );
    }

    private static RunMode parseMode(String rawMode) {
        return switch (rawMode.trim().toLowerCase()) {
            case "interactive" -> RunMode.INTERACTIVE;
            case "demo" -> RunMode.DEMO;
            case "command" -> RunMode.COMMAND;
            default -> throw new ValidationException(
                    "--mode",
                    String.format("Invalid mode '%s'. Expected one of: interactive, demo, command.", rawMode.trim())
            );
        };
    }

    private static boolean parseStrictBoolean(String rawValue, String flagName) {
        String normalized = rawValue.trim().toLowerCase();
        if ("true".equals(normalized)) {
            return true;
        }
        if ("false".equals(normalized)) {
            return false;
        }
        throw new ValidationException(
                flagName,
                String.format("Invalid boolean '%s' for '%s'. Expected 'true' or 'false'.", rawValue.trim(), flagName)
        );
    }

    private static int parseMaxCommands(String rawCount) {
        try {
            int parsed = Integer.parseInt(rawCount.trim());
            if (parsed < MIN_MAX_COMMANDS || parsed > MAX_MAX_COMMANDS) {
                throw new ValidationException(
                        "--max-commands",
                        String.format("Option '--max-commands' must be between %d and %d (got %d).",
                                MIN_MAX_COMMANDS, MAX_MAX_COMMANDS, parsed)
                );
            }
            return parsed;
        } catch (NumberFormatException ex) {
            throw new ValidationException(
                    "--max-commands",
                    String.format("Option '--max-commands' must be a whole number (got '%s').", rawCount.trim())
            );
        }
    }

    public static String usageText() {
        return """
                Usage: LibraryAppMain [options]
                  --interactive                Run interactive CLI catalog loop (default)
                  --demo                       Run non-crashing batch demo sequence
                  --mode=<interactive|demo|command>
                                               Explicit execution mode
                  --cmd=<command>              Execute a single pipe-delimited catalog command
                  --seed=<true|false>          Pre-populate starter books (default: true)
                  --max-commands=<1..500>      Max interactive commands per session (default: 100)
                  --help, -h                   Print this usage summary
                """;
    }
}
