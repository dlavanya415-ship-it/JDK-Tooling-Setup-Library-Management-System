package com.library.validation;

import com.library.exception.ValidationException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import java.time.Year;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class InputValidatorTest {

    @Test
    @DisplayName("Valid ISBN-13 with hyphens is normalized cleanly")
    void validatesAndNormalizesValidIsbn13() {
        String normalized = InputValidator.validateAndNormalizeIsbn(" 978-0-13-468599-1 ");
        assertEquals("9780134685991", normalized);
    }

    @Test
    @DisplayName("Valid ISBN-10 ending with lowercase 'x' normalizes to uppercase 'X'")
    void validatesAndNormalizesValidIsbn10WithX() {
        String normalized = InputValidator.validateAndNormalizeIsbn("0-201-63361-2");
        assertEquals("0201633612", normalized);

        String withCheckX = InputValidator.validateAndNormalizeIsbn("0-306-40615-2");
        assertEquals("0306406152", withCheckX);

        String isbn10X = InputValidator.validateAndNormalizeIsbn("0-8044-2957-x");
        assertEquals("080442957X", isbn10X);
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   ", "\t"})
    @DisplayName("Blank or null ISBN produces a clear field-level validation error")
    void rejectsBlankIsbnWithClearMessage(String badIsbn) {
        ValidationException ex = assertThrows(
                ValidationException.class,
                () -> InputValidator.validateAndNormalizeIsbn(badIsbn)
        );
        assertEquals("isbn", ex.getField());
        assertTrue(ex.getMessage().contains("ISBN must not be blank"),
                "Unexpected message: " + ex.getMessage());
    }

    @ParameterizedTest
    @ValueSource(strings = {"12345", "978-0-13-468599-9", "123-4-56-789012-3", "abcdefghij"})
    @DisplayName("Malformed or invalid-checksum ISBN fails upfront with clear reason")
    void rejectsMalformedOrInvalidChecksumIsbn(String badIsbn) {
        ValidationException ex = assertThrows(
                ValidationException.class,
                () -> InputValidator.validateAndNormalizeIsbn(badIsbn)
        );
        assertEquals("isbn", ex.getField());
        assertTrue(ex.getMessage().contains("Validation error on 'isbn'"));
    }

    @Test
    @DisplayName("Blank title and out-of-range publication year return clear validation messages")
    void rejectsBlankTitleAndUnrealisticYear() {
        ValidationException titleEx = assertThrows(
                ValidationException.class,
                () -> InputValidator.validateTitle("   ")
        );
        assertEquals("title", titleEx.getField());
        assertTrue(titleEx.getMessage().contains("Title must not be blank"));

        int futureYear = Year.now().getValue() + 5;
        ValidationException yearEx = assertThrows(
                ValidationException.class,
                () -> InputValidator.validatePublicationYear(futureYear)
        );
        assertEquals("publicationYear", yearEx.getField());
        assertTrue(yearEx.getMessage().contains("Publication year must be between 1450"));
    }

    @Test
    @DisplayName("Non-numeric or non-positive copy counts produce clear error messages")
    void rejectsInvalidCopyCounts() {
        ValidationException zeroEx = assertThrows(
                ValidationException.class,
                () -> InputValidator.validateCopies(0)
        );
        assertEquals("totalCopies", zeroEx.getField());
        assertTrue(zeroEx.getMessage().contains("between 1 and 1000"));

        ValidationException alphaEx = assertThrows(
                ValidationException.class,
                () -> InputValidator.parseAndValidateCopies("three")
        );
        assertEquals("totalCopies", alphaEx.getField());
        assertTrue(alphaEx.getMessage().contains("whole number"));
    }
}
