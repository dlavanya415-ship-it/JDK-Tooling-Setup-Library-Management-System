import {
  BookNotFoundException,
  CliArgumentParser,
  DEFAULT_MAX_COMMANDS,
  DuplicateBookException,
  InputValidator,
  LibraryCatalogEngine,
  NoCopiesAvailableException,
  ValidationException,
} from './libraryEngine';

export interface UnitTestResult {
  id: string;
  suite:
    | 'CliArgumentParserTest'
    | 'LibraryAppMainTest'
    | 'InputValidatorTest'
    | 'LibraryCatalogServiceTest'
    | 'CatalogRunnerTest';
  name: string;
  passed: boolean;
  durationMs: number;
  assertionSummary: string;
  failureReason?: string;
}

function assertEqual<T>(actual: T, expected: T, label: string): void {
  if (actual !== expected) {
    throw new Error(`${label}: expected '${String(expected)}' but got '${String(actual)}'`);
  }
}

function assertTrue(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

function assertThrows<E extends Error>(
  fn: () => void,
  ctor: new (...args: never[]) => E,
  label: string,
): E {
  try {
    fn();
  } catch (err) {
    if (err instanceof ctor) {
      return err;
    }
    throw new Error(`${label}: expected ${ctor.name}, got ${err instanceof Error ? err.name : String(err)}`);
  }
  throw new Error(`${label}: expected ${ctor.name} to be thrown, but nothing was thrown`);
}

interface TestSpec {
  id: string;
  suite: UnitTestResult['suite'];
  name: string;
  run: () => string;
}

const TEST_SPECS: TestSpec[] = [
  {
    id: 'cli-defaults',
    suite: 'CliArgumentParserTest',
    name: 'Empty arguments resolve to interactive mode with seeded defaults',
    run: () => {
      const parsed = CliArgumentParser.parse([]);
      assertEqual(parsed.mode, 'INTERACTIVE', 'Default mode');
      assertTrue(parsed.seedDefaults, 'Default seedDefaults');
      assertEqual(parsed.maxCommands, DEFAULT_MAX_COMMANDS, 'Default maxCommands');
      return `mode=${parsed.mode}, seedDefaults=${parsed.seedDefaults}, maxCommands=${parsed.maxCommands}`;
    },
  },
  {
    id: 'cli-valid-command',
    suite: 'CliArgumentParserTest',
    name: 'Valid --mode=command, --cmd, --seed=false, and --max-commands parse accurately',
    run: () => {
      const parsed = CliArgumentParser.parse([
        '--mode=command',
        '--cmd',
        'ADD | 978-0-596-00920-5 | Head First Design Patterns | Eric Freeman | 2004 | 2',
        '--seed=false',
        '--max-commands=25',
      ]);
      assertEqual(parsed.mode, 'COMMAND', 'Parsed mode');
      assertTrue(!parsed.seedDefaults, 'seedDefaults=false');
      assertEqual(parsed.maxCommands, 25, 'maxCommands=25');
      return `Parsed COMMAND mode with maxCommands=${parsed.maxCommands} and seedDefaults=false`;
    },
  },
  {
    id: 'cli-missing-value',
    suite: 'CliArgumentParserTest',
    name: 'Missing option values produce clear field-level validation errors',
    run: () => {
      const missingCmd = assertThrows(() => CliArgumentParser.parse(['--cmd']), ValidationException, 'Missing --cmd');
      assertEqual(missingCmd.field, '--cmd', 'Field');
      const emptyMode = assertThrows(() => CliArgumentParser.parse(['--mode=']), ValidationException, 'Empty --mode=');
      assertEqual(emptyMode.field, '--mode', 'Field');
      return `${missingCmd.message} | ${emptyMode.message}`;
    },
  },
  {
    id: 'cli-out-of-range',
    suite: 'CliArgumentParserTest',
    name: 'Out-of-range --max-commands fails with explicit boundary message',
    run: () => {
      const low = assertThrows(() => CliArgumentParser.parse(['--max-commands=0']), ValidationException, 'Zero max');
      const high = assertThrows(() => CliArgumentParser.parse(['--max-commands=501']), ValidationException, 'High max');
      assertTrue(low.message.includes('between 1 and 500'), 'Range message');
      assertTrue(high.message.includes('between 1 and 500'), 'Range message');
      return high.message;
    },
  },
  {
    id: 'cli-malformed-unknown',
    suite: 'CliArgumentParserTest',
    name: 'Malformed types, conflicting modes, and unknown flags are rejected cleanly',
    run: () => {
      const alpha = assertThrows(() => CliArgumentParser.parse(['--max-commands=abc']), ValidationException, 'Alpha max');
      const badBool = assertThrows(() => CliArgumentParser.parse(['--seed=maybe']), ValidationException, 'Bad bool');
      const unknown = assertThrows(() => CliArgumentParser.parse(['--unknown-flag']), ValidationException, 'Unknown');
      assertTrue(alpha.message.includes('whole number'), 'Whole number message');
      assertTrue(badBool.message.includes("'true' or 'false'"), 'Boolean message');
      assertTrue(unknown.message.includes("Unknown argument '--unknown-flag'"), 'Unknown message');
      return `${alpha.message} | ${unknown.message}`;
    },
  },
  {
    id: 'main-invalid-args-noncrash',
    suite: 'LibraryAppMainTest',
    name: 'Out-of-range CLI arguments log WARN via SLF4J and exit cleanly without crashing',
    run: () => {
      const engine = new LibraryCatalogEngine(false);
      const res = engine.runMainWithArgs(['--max-commands=999']);
      assertEqual(res.exitCode, 1, 'Non-crashing exit code');
      assertTrue(res.outputLines[0].includes('[ARGUMENT ERROR]'), 'Argument error output');
      const warnLog = engine.getLogs().find((l) => l.level === 'WARN' && l.message.includes('Invalid command-line arguments'));
      assertTrue(Boolean(warnLog), 'SLF4J WARN logged for invalid args');
      return `${res.outputLines[0]} (exitCode=1, SLF4J WARN recorded)`;
    },
  },
  {
    id: 'main-cmd-updates-catalog',
    suite: 'LibraryAppMainTest',
    name: 'Single-command CLI mode updates the catalog and logs INFO audit entries',
    run: () => {
      const engine = new LibraryCatalogEngine(false);
      const res = engine.runMainWithArgs([
        '--seed=false',
        '--cmd=ADD | 978-0-596-00920-5 | Head First Design Patterns | Eric Freeman | 2004 | 2',
      ]);
      assertEqual(res.exitCode, 0, 'Exit code 0');
      assertEqual(engine.listAllBooks().length, 1, 'Catalog updated');
      const infoLog = engine.getLogs().find((l) => l.level === 'INFO' && l.message.includes('Added book to catalog'));
      assertTrue(Boolean(infoLog), 'SLF4J INFO logged for catalog update');
      return `Catalog size=1 (${engine.listAllBooks()[0].title}), SLF4J INFO recorded`;
    },
  },
  {
    id: 'validator-isbn13',
    suite: 'InputValidatorTest',
    name: 'Valid ISBN-13 with hyphens is normalized cleanly',
    run: () => {
      const normalized = InputValidator.validateAndNormalizeIsbn(' 978-0-13-468599-1 ');
      assertEqual(normalized, '9780134685991', 'Normalized ISBN-13');
      return "Normalized ' 978-0-13-468599-1 ' -> '9780134685991'";
    },
  },
  {
    id: 'validator-isbn10-x',
    suite: 'InputValidatorTest',
    name: "Valid ISBN-10 ending with lowercase 'x' normalizes to 'X'",
    run: () => {
      const normalized = InputValidator.validateAndNormalizeIsbn('0-8044-2957-x');
      assertEqual(normalized, '080442957X', 'Normalized ISBN-10');
      return "Normalized '0-8044-2957-x' -> '080442957X'";
    },
  },
  {
    id: 'validator-blank-isbn',
    suite: 'InputValidatorTest',
    name: 'Blank or null ISBN produces clear field-level error',
    run: () => {
      const ex = assertThrows(
        () => InputValidator.validateAndNormalizeIsbn('   '),
        ValidationException,
        'Blank ISBN',
      );
      assertEqual(ex.field, 'isbn', 'Validation field');
      assertTrue(ex.message.includes('ISBN must not be blank'), 'Expected clear blank ISBN message');
      return ex.message;
    },
  },
  {
    id: 'validator-bad-checksum',
    suite: 'InputValidatorTest',
    name: 'Malformed or invalid-checksum ISBN fails upfront',
    run: () => {
      const ex = assertThrows(
        () => InputValidator.validateAndNormalizeIsbn('978-0-13-468599-9'),
        ValidationException,
        'Bad check digit',
      );
      assertEqual(ex.field, 'isbn', 'Validation field');
      assertTrue(ex.message.includes('valid check digit'), 'Expected check-digit guidance');
      return ex.message;
    },
  },
  {
    id: 'validator-title-year',
    suite: 'InputValidatorTest',
    name: 'Blank title and unrealistic year return clear messages',
    run: () => {
      const titleEx = assertThrows(() => InputValidator.validateTitle('  '), ValidationException, 'Blank title');
      assertEqual(titleEx.field, 'title', 'Title field');
      const yearEx = assertThrows(
        () => InputValidator.validatePublicationYear(new Date().getFullYear() + 10),
        ValidationException,
        'Future year',
      );
      assertEqual(yearEx.field, 'publicationYear', 'Year field');
      return `${titleEx.message} | ${yearEx.message}`;
    },
  },
  {
    id: 'validator-copies',
    suite: 'InputValidatorTest',
    name: 'Non-numeric or zero copy counts return clear errors',
    run: () => {
      const zeroEx = assertThrows(() => InputValidator.validateCopies(0), ValidationException, 'Zero copies');
      const textEx = assertThrows(
        () => InputValidator.parseAndValidateCopies('three'),
        ValidationException,
        'Non-numeric copies',
      );
      assertEqual(zeroEx.field, 'totalCopies', 'Zero field');
      assertEqual(textEx.field, 'totalCopies', 'Alpha field');
      return `${zeroEx.message} | ${textEx.message}`;
    },
  },
  {
    id: 'service-add-search',
    suite: 'LibraryCatalogServiceTest',
    name: 'Valid book entry is normalized, stored, and searchable',
    run: () => {
      const engine = new LibraryCatalogEngine(false);
      const saved = engine.addBook('978-0-13-468599-1', '  Effective Java ', ' Joshua Bloch ', 2018, 2);
      assertEqual(saved.isbn, '9780134685991', 'Saved ISBN');
      assertEqual(saved.title, 'Effective Java', 'Trimmed title');
      const hits = engine.searchByQuery('bloch');
      assertEqual(hits.length, 1, 'Search match count');
      return `Stored '${saved.title}' (${saved.isbn}) and matched 1 search result`;
    },
  },
  {
    id: 'service-duplicate-isbn',
    suite: 'LibraryCatalogServiceTest',
    name: 'Duplicate ISBN (even with different hyphens) is rejected',
    run: () => {
      const engine = new LibraryCatalogEngine(false);
      engine.addBook('978-0-13-468599-1', 'Effective Java', 'Joshua Bloch', 2018, 2);
      const ex = assertThrows(
        () => engine.addBook('9780134685991', 'Effective Java 3rd Ed', 'Joshua Bloch', 2018, 1),
        DuplicateBookException,
        'Duplicate ISBN',
      );
      assertEqual(engine.listAllBooks().length, 1, 'Catalog size unchanged');
      return ex.message;
    },
  },
  {
    id: 'service-no-mutate-invalid',
    suite: 'LibraryCatalogServiceTest',
    name: 'Invalid entry throws ValidationException before mutating catalog',
    run: () => {
      const engine = new LibraryCatalogEngine(false);
      const ex = assertThrows(
        () => engine.addBook('978-0-13-468599-1', '', 'Joshua Bloch', 2018, 2),
        ValidationException,
        'Blank title',
      );
      assertEqual(engine.listAllBooks().length, 0, 'Catalog remains empty');
      return `${ex.message} (catalog size = 0)`;
    },
  },
  {
    id: 'service-borrow-return',
    suite: 'LibraryCatalogServiceTest',
    name: 'Borrow and return lifecycle enforces copy availability limits',
    run: () => {
      const engine = new LibraryCatalogEngine(false);
      engine.addBook('978-0-13-235088-4', 'Clean Code', 'Robert C. Martin', 2008, 1);
      const borrowed = engine.borrowBook('978-0-13-235088-4');
      assertEqual(borrowed.availableCopies, 0, 'Available after borrow');
      const emptyEx = assertThrows(
        () => engine.borrowBook('978-0-13-235088-4'),
        NoCopiesAvailableException,
        'Borrow when 0 available',
      );
      const returned = engine.returnBook('978-0-13-235088-4');
      assertEqual(returned.availableCopies, 1, 'Available after return');
      return emptyEx.message;
    },
  },
  {
    id: 'service-not-found',
    suite: 'LibraryCatalogServiceTest',
    name: 'Looking up a nonexistent valid ISBN throws BookNotFoundException',
    run: () => {
      const engine = new LibraryCatalogEngine(false);
      const ex = assertThrows(
        () => engine.findByIsbn('978-0-13-999999-4'),
        BookNotFoundException,
        'Missing ISBN',
      );
      return ex.message;
    },
  },
  {
    id: 'runner-continues-after-errors',
    suite: 'CatalogRunnerTest',
    name: 'Runner catches validation/duplicate errors and continues safely',
    run: () => {
      const engine = new LibraryCatalogEngine(false);
      const badIsbn = engine.processCommandSafely('ADD | bad-isbn | Broken | Author | 2020 | 1');
      const valid1 = engine.processCommandSafely('ADD | 978-0-13-468599-1 | Effective Java | Joshua Bloch | 2018 | 1');
      const dup = engine.processCommandSafely('ADD | 978-0-13-468599-1 | Effective Java Dup | Joshua Bloch | 2018 | 1');
      const unknown = engine.processCommandSafely('UNKNOWN_CMD | test');
      const valid2 = engine.processCommandSafely('ADD | 978-0-596-00920-5 | Head First Design Patterns | Eric Freeman | 2004 | 2');
      assertTrue(!badIsbn.ok && badIsbn.errorType === 'validation', 'Bad ISBN flagged as validation');
      assertTrue(valid1.ok, 'First valid book added');
      assertTrue(!dup.ok && dup.errorType === 'domain', 'Duplicate flagged as domain error');
      assertTrue(!unknown.ok && unknown.errorType === 'validation', 'Unknown command handled safely');
      assertTrue(valid2.ok, 'Runner continued and accepted subsequent valid book');
      assertEqual(engine.listAllBooks().length, 2, 'Two valid books persisted');
      return 'Recovered from 3 invalid/duplicate commands and processed 2 valid entries';
    },
  },
  {
    id: 'runner-unexpected-runtime',
    suite: 'CatalogRunnerTest',
    name: 'Runner catches unexpected RuntimeException and logs stack trace safely',
    run: () => {
      const engine = new LibraryCatalogEngine(false);
      const crashed = engine.processCommandSafely('FIND | 978-0-13-468599-1', true);
      const recovered = engine.processCommandSafely('ADD | 978-0-13-468599-1 | Effective Java | Joshua Bloch | 2018 | 2');
      assertTrue(!crashed.ok && crashed.errorType === 'unexpected', 'Unexpected runtime fault caught');
      assertTrue(recovered.ok, 'Catalog remained operational after runtime fault');
      const errorLog = engine.getLogs().find((l) => l.level === 'ERROR');
      assertTrue(Boolean(errorLog?.stackTrace), 'SLF4J ERROR log recorded stack trace');
      return crashed.outputLines[0];
    },
  },
];

export function runAllMirrorUnitTests(): UnitTestResult[] {
  return TEST_SPECS.map((spec) => {
    const start = performance.now();
    try {
      const summary = spec.run();
      return {
        id: spec.id,
        suite: spec.suite,
        name: spec.name,
        passed: true,
        durationMs: Math.max(0.1, Number((performance.now() - start).toFixed(2))),
        assertionSummary: summary,
      };
    } catch (err) {
      return {
        id: spec.id,
        suite: spec.suite,
        name: spec.name,
        passed: false,
        durationMs: Math.max(0.1, Number((performance.now() - start).toFixed(2))),
        assertionSummary: 'Assertion failed',
        failureReason: err instanceof Error ? err.message : String(err),
      };
    }
  });
}
