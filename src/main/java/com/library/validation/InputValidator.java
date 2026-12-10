package com.library.validation;

import com.library.exception.ValidationException;

import java.time.Year;

/**
 * Performs strict upfront validation and normalization for all catalog inputs.
 * Every validation failure throws a {@link ValidationException} with a clear field name
 * and actionable explanation before any domain state is mutated.
 */
public final class InputValidator {

    public static final int MIN_PUBLICATION_YEAR = 1450;
    public static final int MAX_TITLE_LENGTH = 200;
    public static final int MAX_AUTHOR_LENGTH = 120;
    public static final int MAX_COPIES = 1000;

    private InputValidator() {
    }

    /**
     * Normalizes hyphens/spaces and validates an ISBN-10 or ISBN-13 string, including check digit.
     */
    public static String validateAndNormalizeIsbn(String rawIsbn) {
        if (rawIsbn == null || rawIsbn.isBlank()) {
            throw new ValidationException("isbn", "ISBN must not be blank.");
        }

        String normalized = rawIsbn.replace("-", "").replace(" ", "").trim().toUpperCase();

        if (normalized.length() == 10) {
            if (!isValidIsbn10(normalized)) {
                throw new ValidationException(
                        "isbn",
                        String.format("'%s' is not a valid ISBN-10 (expected 9 digits plus digit or 'X' with valid check digit).", rawIsbn.trim())
                );
            }
            return normalized;
        }

        if (normalized.length() == 13) {
            if (!isValidIsbn13(normalized)) {
                throw new ValidationException(
                        "isbn",
                        String.format("'%s' is not a valid ISBN-13 (expected 13 digits starting with 978/979 and a valid check digit).", rawIsbn.trim())
                );
            }
            return normalized;
        }

        throw new ValidationException(
                "isbn",
                String.format("'%s' has invalid length (%d characters after removing hyphens; expected 10 or 13).",
                        rawIsbn.trim(), normalized.length())
        );
    }

    public static String validateTitle(String rawTitle) {
        if (rawTitle == null || rawTitle.isBlank()) {
            throw new ValidationException("title", "Title must not be blank.");
        }
        String trimmed = rawTitle.trim();
        if (trimmed.length() > MAX_TITLE_LENGTH) {
            throw new ValidationException(
                    "title",
                    String.format("Title exceeds maximum length of %d characters (got %d).",
                            MAX_TITLE_LENGTH, trimmed.length())
            );
        }
        return trimmed;
    }

    public static String validateAuthor(String rawAuthor) {
        if (rawAuthor == null || rawAuthor.isBlank()) {
            throw new ValidationException("author", "Author name must not be blank.");
        }
        String trimmed = rawAuthor.trim();
        if (trimmed.length() > MAX_AUTHOR_LENGTH) {
            throw new ValidationException(
                    "author",
                    String.format("Author name exceeds maximum length of %d characters (got %d).",
                            MAX_AUTHOR_LENGTH, trimmed.length())
            );
        }
        return trimmed;
    }

    public static int validatePublicationYear(int year) {
        int maxYear = Year.now().getValue() + 1;
        if (year < MIN_PUBLICATION_YEAR || year > maxYear) {
            throw new ValidationException(
                    "publicationYear",
                    String.format("Publication year must be between %d and %d (got %d).",
                            MIN_PUBLICATION_YEAR, maxYear, year)
            );
        }
        return year;
    }

    public static int parseAndValidateYear(String rawYear) {
        if (rawYear == null || rawYear.isBlank()) {
            throw new ValidationException("publicationYear", "Publication year must not be blank.");
        }
        try {
            int parsed = Integer.parseInt(rawYear.trim());
            return validatePublicationYear(parsed);
        } catch (NumberFormatException ex) {
            throw new ValidationException(
                    "publicationYear",
                    String.format("Publication year must be a whole number (got '%s').", rawYear.trim())
            );
        }
    }

    public static int validateCopies(int copies) {
        if (copies < 1 || copies > MAX_COPIES) {
            throw new ValidationException(
                    "totalCopies",
                    String.format("Copy count must be between 1 and %d (got %d).", MAX_COPIES, copies)
            );
        }
        return copies;
    }

    public static int parseAndValidateCopies(String rawCopies) {
        if (rawCopies == null || rawCopies.isBlank()) {
            throw new ValidationException("totalCopies", "Copy count must not be blank.");
        }
        try {
            int parsed = Integer.parseInt(rawCopies.trim());
            return validateCopies(parsed);
        } catch (NumberFormatException ex) {
            throw new ValidationException(
                    "totalCopies",
                    String.format("Copy count must be a whole number (got '%s').", rawCopies.trim())
            );
        }
    }

    public static String validateSearchQuery(String rawQuery) {
        if (rawQuery == null || rawQuery.isBlank()) {
            throw new ValidationException("query", "Search query must not be blank.");
        }
        String trimmed = rawQuery.trim();
        if (trimmed.length() > 100) {
            throw new ValidationException("query", "Search query must not exceed 100 characters.");
        }
        return trimmed;
    }

    private static boolean isValidIsbn10(String isbn10) {
        int sum = 0;
        for (int i = 0; i < 10; i++) {
            char c = isbn10.charAt(i);
            int value;
            if (i == 9 && c == 'X') {
                value = 10;
            } else if (Character.isDigit(c)) {
                value = c - '0';
            } else {
                return false;
            }
            sum += value * (10 - i);
        }
        return sum % 11 == 0;
    }

    private static boolean isValidIsbn13(String isbn13) {
        if (!isbn13.startsWith("978") && !isbn13.startsWith("979")) {
            return false;
        }
        int sum = 0;
        for (int i = 0; i < 13; i++) {
            char c = isbn13.charAt(i);
            if (!Character.isDigit(c)) {
                return false;
            }
            int digit = c - '0';
            sum += (i % 2 == 0) ? digit : digit * 3;
        }
        return sum % 10 == 0;
    }
}
