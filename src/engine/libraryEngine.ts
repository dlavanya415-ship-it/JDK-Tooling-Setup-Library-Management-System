export class LibraryException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LibraryException';
  }
}

export class ValidationException extends LibraryException {
  public readonly field: string;

  constructor(field: string, message: string) {
    super(`Validation error on '${field}': ${message}`);
    this.name = 'ValidationException';
    this.field = field;
  }
}

export class DuplicateBookException extends LibraryException {
  public readonly isbn: string;

  constructor(isbn: string) {
    super(`A book with ISBN '${isbn}' already exists in the catalog.`);
    this.name = 'DuplicateBookException';
    this.isbn = isbn;
  }
}

export class BookNotFoundException extends LibraryException {
  public readonly isbn: string;

  constructor(isbn: string) {
    super(`No book found in the catalog with ISBN '${isbn}'.`);
    this.name = 'BookNotFoundException';
    this.isbn = isbn;
  }
}

export class NoCopiesAvailableException extends LibraryException {
  constructor(message: string) {
    super(message);
    this.name = 'NoCopiesAvailableException';
  }
}

export interface BookRecord {
  isbn: string;
  title: string;
  author: string;
  publicationYear: number;
  totalCopies: number;
  availableCopies: number;
}

export type LogLevel = 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';

export interface LogEntry {
  id: string;
  timestamp: string;
  thread: string;
  level: LogLevel;
  logger: string;
  message: string;
  stackTrace?: string;
}

export interface RunnerCommandResult {
  ok: boolean;
  outputLines: string[];
  errorType?: 'validation' | 'domain' | 'unexpected';
  field?: string;
  exitCode?: number;
}

export type CliRunMode = 'INTERACTIVE' | 'DEMO' | 'COMMAND' | 'HELP';

export interface ParsedCliArgs {
  mode: CliRunMode;
  seedDefaults: boolean;
  maxCommands: number;
  singleCommand: string | null;
}

export const MIN_PUBLICATION_YEAR = 1450;
export const MAX_TITLE_LENGTH = 200;
export const MAX_AUTHOR_LENGTH = 120;
export const MAX_COPIES = 1000;
export const MIN_MAX_COMMANDS = 1;
export const MAX_MAX_COMMANDS = 500;
export const DEFAULT_MAX_COMMANDS = 100;

export function tokenizeCliArgs(rawLine: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;

  for (let i = 0; i < rawLine.length; i++) {
    const ch = rawLine[i];
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
    } else {
      current += ch;
    }
  }

  if (quote) {
    throw new ValidationException('args', 'Unterminated quote in command-line arguments.');
  }
  if (current.length > 0) {
    tokens.push(current);
  }
  return tokens;
}

export const CliArgumentParser = {
  parse(args: string[] | null | undefined): ParsedCliArgs {
    if (!args || args.length === 0) {
      return {
        mode: 'INTERACTIVE',
        seedDefaults: true,
        maxCommands: DEFAULT_MAX_COMMANDS,
        singleCommand: null,
      };
    }

    let mode: CliRunMode | null = null;
    let seedDefaults = true;
    let maxCommands = DEFAULT_MAX_COMMANDS;
    let singleCommand: string | null = null;

    const assignMode = (next: CliRunMode): CliRunMode => {
      if (mode !== null && mode !== next) {
        throw new ValidationException(
          '--mode',
          `Conflicting execution modes specified ('${mode.toLowerCase()}' and '${next.toLowerCase()}'). Specify only one mode.`,
        );
      }
      return next;
    };

    const extractFlagValue = (token: string, index: number, flagName: string): { value: string; nextIndex: number } => {
      if (token === flagName) {
        if (index + 1 >= args.length) {
          throw new ValidationException(flagName, `Missing value for option '${flagName}'.`);
        }
        const next = args[index + 1];
        if (!next || next.trim().length === 0 || next.startsWith('--')) {
          throw new ValidationException(flagName, `Missing value for option '${flagName}'.`);
        }
        return { value: next, nextIndex: index + 1 };
      }
      if (token.startsWith(`${flagName}=`)) {
        const value = token.slice(flagName.length + 1);
        if (value.trim().length === 0) {
          throw new ValidationException(flagName, `Option '${flagName}=' must include a value.`);
        }
        return { value, nextIndex: index };
      }
      throw new ValidationException(
        'args',
        `Malformed option '${token}'. Use '${flagName}=<value>' or '${flagName} <value>'.`,
      );
    };

    for (let i = 0; i < args.length; i++) {
      const token = args[i];
      if (!token || token.trim().length === 0) {
        throw new ValidationException('args', 'Blank command-line argument is not allowed.');
      }

      if (token.toLowerCase() === '--help' || token.toLowerCase() === '-h') {
        return { mode: 'HELP', seedDefaults, maxCommands, singleCommand: null };
      }
      if (token.toLowerCase() === '--demo') {
        mode = assignMode('DEMO');
        continue;
      }
      if (token.toLowerCase() === '--interactive') {
        mode = assignMode('INTERACTIVE');
        continue;
      }
      if (token.startsWith('--mode')) {
        const { value, nextIndex } = extractFlagValue(token, i, '--mode');
        i = nextIndex;
        const normalized = value.trim().toLowerCase();
        if (normalized === 'interactive') mode = assignMode('INTERACTIVE');
        else if (normalized === 'demo') mode = assignMode('DEMO');
        else if (normalized === 'command') mode = assignMode('COMMAND');
        else {
          throw new ValidationException(
            '--mode',
            `Invalid mode '${value.trim()}'. Expected one of: interactive, demo, command.`,
          );
        }
        continue;
      }
      if (token.startsWith('--seed')) {
        const { value, nextIndex } = extractFlagValue(token, i, '--seed');
        i = nextIndex;
        const normalized = value.trim().toLowerCase();
        if (normalized === 'true') seedDefaults = true;
        else if (normalized === 'false') seedDefaults = false;
        else {
          throw new ValidationException(
            '--seed',
            `Invalid boolean '${value.trim()}' for '--seed'. Expected 'true' or 'false'.`,
          );
        }
        continue;
      }
      if (token.startsWith('--max-commands')) {
        const { value, nextIndex } = extractFlagValue(token, i, '--max-commands');
        i = nextIndex;
        const trimmed = value.trim();
        if (!/^-?\d+$/.test(trimmed)) {
          throw new ValidationException(
            '--max-commands',
            `Option '--max-commands' must be a whole number (got '${trimmed}').`,
          );
        }
        const parsed = Number.parseInt(trimmed, 10);
        if (parsed < MIN_MAX_COMMANDS || parsed > MAX_MAX_COMMANDS) {
          throw new ValidationException(
            '--max-commands',
            `Option '--max-commands' must be between ${MIN_MAX_COMMANDS} and ${MAX_MAX_COMMANDS} (got ${parsed}).`,
          );
        }
        maxCommands = parsed;
        continue;
      }
      if (token.startsWith('--cmd')) {
        const { value, nextIndex } = extractFlagValue(token, i, '--cmd');
        i = nextIndex;
        if (value.trim().length === 0) {
          throw new ValidationException('--cmd', "Option '--cmd' requires a non-blank catalog command.");
        }
        singleCommand = value.trim();
        mode = assignMode('COMMAND');
        continue;
      }

      throw new ValidationException(
        'args',
        `Unknown argument '${token}'. Supported flags: --demo, --interactive, --mode=<interactive|demo|command>, --cmd=<command>, --seed=<true|false>, --max-commands=<1..500>, --help.`,
      );
    }

    const resolvedMode = mode ?? 'INTERACTIVE';
    if (resolvedMode === 'COMMAND' && (!singleCommand || singleCommand.trim().length === 0)) {
      throw new ValidationException(
        '--cmd',
        `Mode 'command' requires '--cmd=<command>' (for example: --mode=command --cmd="LIST").`,
      );
    }

    return {
      mode: resolvedMode,
      seedDefaults,
      maxCommands,
      singleCommand,
    };
  },

  usageText(): string {
    return [
      'Usage: LibraryAppMain [options]',
      '  --interactive                    Run interactive CLI catalog loop (default)',
      '  --demo                           Run non-crashing batch demo sequence',
      '  --mode=<interactive|demo|command>',
      '  --cmd=<command>                  Execute a single pipe-delimited catalog command',
      '  --seed=<true|false>              Pre-populate starter books (default: true)',
      '  --max-commands=<1..500>          Max interactive commands per session (default: 100)',
      '  --help, -h                       Print this usage summary',
    ].join('\n');
  },
};

function isValidIsbn10(isbn10: string): boolean {
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const ch = isbn10.charAt(i);
    let value: number;
    if (i === 9 && ch === 'X') {
      value = 10;
    } else if (/^\d$/.test(ch)) {
      value = ch.charCodeAt(0) - 48;
    } else {
      return false;
    }
    sum += value * (10 - i);
  }
  return sum % 11 === 0;
}

function isValidIsbn13(isbn13: string): boolean {
  if (!isbn13.startsWith('978') && !isbn13.startsWith('979')) {
    return false;
  }
  let sum = 0;
  for (let i = 0; i < 13; i++) {
    const ch = isbn13.charAt(i);
    if (!/^\d$/.test(ch)) {
      return false;
    }
    const digit = ch.charCodeAt(0) - 48;
    sum += i % 2 === 0 ? digit : digit * 3;
  }
  return sum % 10 === 0;
}

export const InputValidator = {
  validateAndNormalizeIsbn(rawIsbn: string | null | undefined): string {
    if (!rawIsbn || rawIsbn.trim().length === 0) {
      throw new ValidationException('isbn', 'ISBN must not be blank.');
    }
    const normalized = rawIsbn.replace(/[-\s]/g, '').trim().toUpperCase();

    if (normalized.length === 10) {
      if (!isValidIsbn10(normalized)) {
        throw new ValidationException(
          'isbn',
          `'${rawIsbn.trim()}' is not a valid ISBN-10 (expected 9 digits plus digit or 'X' with valid check digit).`,
        );
      }
      return normalized;
    }

    if (normalized.length === 13) {
      if (!isValidIsbn13(normalized)) {
        throw new ValidationException(
          'isbn',
          `'${rawIsbn.trim()}' is not a valid ISBN-13 (expected 13 digits starting with 978/979 and a valid check digit).`,
        );
      }
      return normalized;
    }

    throw new ValidationException(
      'isbn',
      `'${rawIsbn.trim()}' has invalid length (${normalized.length} characters after removing hyphens; expected 10 or 13).`,
    );
  },

  validateTitle(rawTitle: string | null | undefined): string {
    if (!rawTitle || rawTitle.trim().length === 0) {
      throw new ValidationException('title', 'Title must not be blank.');
    }
    const trimmed = rawTitle.trim();
    if (trimmed.length > MAX_TITLE_LENGTH) {
      throw new ValidationException(
        'title',
        `Title exceeds maximum length of ${MAX_TITLE_LENGTH} characters (got ${trimmed.length}).`,
      );
    }
    return trimmed;
  },

  validateAuthor(rawAuthor: string | null | undefined): string {
    if (!rawAuthor || rawAuthor.trim().length === 0) {
      throw new ValidationException('author', 'Author name must not be blank.');
    }
    const trimmed = rawAuthor.trim();
    if (trimmed.length > MAX_AUTHOR_LENGTH) {
      throw new ValidationException(
        'author',
        `Author name exceeds maximum length of ${MAX_AUTHOR_LENGTH} characters (got ${trimmed.length}).`,
      );
    }
    return trimmed;
  },

  validatePublicationYear(year: number): number {
    const maxYear = new Date().getFullYear() + 1;
    if (!Number.isInteger(year) || year < MIN_PUBLICATION_YEAR || year > maxYear) {
      throw new ValidationException(
        'publicationYear',
        `Publication year must be between ${MIN_PUBLICATION_YEAR} and ${maxYear} (got ${year}).`,
      );
    }
    return year;
  },

  parseAndValidateYear(rawYear: string | null | undefined): number {
    if (!rawYear || rawYear.trim().length === 0) {
      throw new ValidationException('publicationYear', 'Publication year must not be blank.');
    }
    const trimmed = rawYear.trim();
    if (!/^-?\d+$/.test(trimmed)) {
      throw new ValidationException(
        'publicationYear',
        `Publication year must be a whole number (got '${trimmed}').`,
      );
    }
    return InputValidator.validatePublicationYear(Number.parseInt(trimmed, 10));
  },

  validateCopies(copies: number): number {
    if (!Number.isInteger(copies) || copies < 1 || copies > MAX_COPIES) {
      throw new ValidationException(
        'totalCopies',
        `Copy count must be between 1 and ${MAX_COPIES} (got ${copies}).`,
      );
    }
    return copies;
  },

  parseAndValidateCopies(rawCopies: string | null | undefined): number {
    if (!rawCopies || rawCopies.trim().length === 0) {
      throw new ValidationException('totalCopies', 'Copy count must not be blank.');
    }
    const trimmed = rawCopies.trim();
    if (!/^-?\d+$/.test(trimmed)) {
      throw new ValidationException(
        'totalCopies',
        `Copy count must be a whole number (got '${trimmed}').`,
      );
    }
    return InputValidator.validateCopies(Number.parseInt(trimmed, 10));
  },

  validateSearchQuery(rawQuery: string | null | undefined): string {
    if (!rawQuery || rawQuery.trim().length === 0) {
      throw new ValidationException('query', 'Search query must not be blank.');
    }
    const trimmed = rawQuery.trim();
    if (trimmed.length > 100) {
      throw new ValidationException('query', 'Search query must not exceed 100 characters.');
    }
    return trimmed;
  },
};

function formatLogTimestamp(date: Date): string {
  const pad = (n: number, width = 2) => String(n).padStart(width, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}`
  );
}

export class LibraryCatalogEngine {
  private books: Map<string, BookRecord> = new Map();
  private logs: LogEntry[] = [];
  private logCounter = 0;

  constructor(seedDefaults = true) {
    this.emitLog('INFO', 'com.library.LibraryAppMain', 'Starting Library Management System (argsCount=0)');
    if (seedDefaults) {
      this.seedDefaultCatalog();
    }
  }

  private seedDefaultCatalog(): void {
    if (this.books.size > 0) return;
    this.addBook('978-0-13-468599-1', 'Effective Java', 'Joshua Bloch', 2018, 3);
    this.addBook('978-0-13-235088-4', 'Clean Code', 'Robert C. Martin', 2008, 2);
    this.addBook('978-0-201-63361-0', 'Design Patterns', 'Erich Gamma et al.', 1994, 2);
  }

  private emitLog(level: LogLevel, logger: string, message: string, stackTrace?: string): void {
    this.logCounter += 1;
    this.logs.unshift({
      id: `log-${this.logCounter}`,
      timestamp: formatLogTimestamp(new Date()),
      thread: 'main',
      level,
      logger,
      message,
      stackTrace,
    });
  }

  addBook(rawIsbn: string, rawTitle: string, rawAuthor: string, publicationYear: number, totalCopies: number): BookRecord {
    const isbn = InputValidator.validateAndNormalizeIsbn(rawIsbn);
    const title = InputValidator.validateTitle(rawTitle);
    const author = InputValidator.validateAuthor(rawAuthor);
    const validYear = InputValidator.validatePublicationYear(publicationYear);
    const validCopies = InputValidator.validateCopies(totalCopies);

    if (this.books.has(isbn)) {
      this.emitLog('WARN', 'com.library.service.LibraryCatalogService', `Rejected duplicate book registration for ISBN ${isbn}`);
      throw new DuplicateBookException(isbn);
    }

    const record: BookRecord = {
      isbn,
      title,
      author,
      publicationYear: validYear,
      totalCopies: validCopies,
      availableCopies: validCopies,
    };
    this.books.set(isbn, record);
    this.emitLog(
      'INFO',
      'com.library.service.LibraryCatalogService',
      `Added book to catalog: isbn=${isbn}, title='${title}', author='${author}', year=${validYear}, copies=${validCopies}`,
    );
    return { ...record };
  }

  borrowBook(rawIsbn: string): BookRecord {
    const isbn = InputValidator.validateAndNormalizeIsbn(rawIsbn);
    const book = this.getRequiredBook(isbn);
    if (book.availableCopies <= 0) {
      throw new NoCopiesAvailableException(
        `All ${book.totalCopies} copies of '${book.title}' (ISBN ${isbn}) are currently checked out.`,
      );
    }
    book.availableCopies -= 1;
    this.emitLog(
      'INFO',
      'com.library.service.LibraryCatalogService',
      `Checked out copy: isbn=${isbn}, title='${book.title}', remainingAvailable=${book.availableCopies}/${book.totalCopies}`,
    );
    return { ...book };
  }

  returnBook(rawIsbn: string): BookRecord {
    const isbn = InputValidator.validateAndNormalizeIsbn(rawIsbn);
    const book = this.getRequiredBook(isbn);
    if (book.availableCopies >= book.totalCopies) {
      throw new NoCopiesAvailableException(
        `All ${book.totalCopies} copies of '${book.title}' (ISBN ${isbn}) are already in the library.`,
      );
    }
    book.availableCopies += 1;
    this.emitLog(
      'INFO',
      'com.library.service.LibraryCatalogService',
      `Returned copy: isbn=${isbn}, title='${book.title}', available=${book.availableCopies}/${book.totalCopies}`,
    );
    return { ...book };
  }

  findByIsbn(rawIsbn: string): BookRecord {
    const isbn = InputValidator.validateAndNormalizeIsbn(rawIsbn);
    return { ...this.getRequiredBook(isbn) };
  }

  searchByQuery(rawQuery: string): BookRecord[] {
    const query = InputValidator.validateSearchQuery(rawQuery).toLowerCase();
    const matches = Array.from(this.books.values())
      .filter(
        (b) =>
          b.title.toLowerCase().includes(query) ||
          b.author.toLowerCase().includes(query) ||
          b.isbn.toLowerCase().includes(query),
      )
      .map((b) => ({ ...b }));
    this.emitLog(
      'DEBUG',
      'com.library.service.LibraryCatalogService',
      `Catalog search for '${query}' returned ${matches.length} match(es)`,
    );
    return matches;
  }

  listAllBooks(): BookRecord[] {
    return Array.from(this.books.values()).map((b) => ({ ...b }));
  }

  getLogs(): LogEntry[] {
    return [...this.logs];
  }

  clearLogs(): void {
    this.logs = [];
    this.emitLog('INFO', 'ch.qos.logback.core.rolling.RollingFileAppender', 'Rotated log buffer; active file logs/library-app.log');
  }

  runMainWithArgs(argsOrLine: string | string[]): RunnerCommandResult {
    let args: string[];
    try {
      args = typeof argsOrLine === 'string' ? tokenizeCliArgs(argsOrLine) : argsOrLine;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.emitLog('WARN', 'com.library.LibraryAppMain', `Invalid command-line arguments: reason='${msg}'`);
      return {
        ok: false,
        errorType: 'validation',
        exitCode: 1,
        outputLines: [`[ARGUMENT ERROR] ${msg}`, CliArgumentParser.usageText()],
      };
    }

    this.emitLog('INFO', 'com.library.LibraryAppMain', `Starting Library Management System (argsCount=${args.length})`);

    let parsed: ParsedCliArgs;
    try {
      parsed = CliArgumentParser.parse(args);
    } catch (err) {
      if (err instanceof ValidationException) {
        this.emitLog(
          'WARN',
          'com.library.LibraryAppMain',
          `Invalid command-line arguments: field='${err.field}', reason='${err.message}'`,
        );
        return {
          ok: false,
          errorType: 'validation',
          field: err.field,
          exitCode: 1,
          outputLines: [`[ARGUMENT ERROR] ${err.message}`, CliArgumentParser.usageText()],
        };
      }
      throw err;
    }

    if (parsed.mode === 'HELP') {
      this.emitLog('INFO', 'com.library.LibraryAppMain', 'Printed CLI usage summary and exited cleanly.');
      return { ok: true, exitCode: 0, outputLines: [CliArgumentParser.usageText()] };
    }

    if (parsed.mode === 'DEMO') {
      const demoRes = this.processCommandSafely('DEMO');
      this.emitLog('INFO', 'com.library.LibraryAppMain', 'Library Management System exited cleanly.');
      return { ...demoRes, exitCode: 0 };
    }

    if (parsed.mode === 'COMMAND' && parsed.singleCommand) {
      if (parsed.seedDefaults) {
        this.seedDefaultCatalog();
      }
      const cmdRes = this.processCommandSafely(parsed.singleCommand);
      this.emitLog('INFO', 'com.library.LibraryAppMain', `Completed single-command CLI execution (success=${cmdRes.ok}).`);
      return { ...cmdRes, exitCode: cmdRes.ok ? 0 : 1 };
    }

    this.emitLog(
      'INFO',
      'com.library.LibraryAppMain',
      `Validated interactive launch flags (seed=${parsed.seedDefaults}, maxCommands=${parsed.maxCommands})`,
    );
    return {
      ok: true,
      exitCode: 0,
      outputLines: [
        `[OK] Interactive mode configured (seedDefaults=${parsed.seedDefaults}, maxCommands=${parsed.maxCommands}).`,
      ],
    };
  }

  processCommandSafely(rawCommand: string, injectUnexpectedFault = false): RunnerCommandResult {
    try {
      if (injectUnexpectedFault) {
        throw new Error('IllegalStateException: Simulated storage connection interruption');
      }
      const lines = this.executeCommand(rawCommand);
      return { ok: true, outputLines: lines };
    } catch (err) {
      if (err instanceof ValidationException) {
        this.emitLog(
          'WARN',
          'com.library.runner.CatalogRunner',
          `Validation rejected command [${rawCommand}]: field='${err.field}', reason='${err.message}'`,
        );
        return {
          ok: false,
          errorType: 'validation',
          field: err.field,
          outputLines: [`[VALIDATION ERROR] ${err.message}`],
        };
      }
      if (err instanceof LibraryException) {
        this.emitLog(
          'WARN',
          'com.library.runner.CatalogRunner',
          `Domain rule prevented command [${rawCommand}]: ${err.message}`,
        );
        return {
          ok: false,
          errorType: 'domain',
          outputLines: [`[CATALOG ERROR] ${err.message}`],
        };
      }
      const message = err instanceof Error ? err.message : String(err);
      this.emitLog(
        'ERROR',
        'com.library.runner.CatalogRunner',
        `Unexpected runtime error while executing command [${rawCommand}]; recovering safely.`,
        `java.lang.IllegalStateException: ${message}\n\tat com.library.runner.CatalogRunner.executeCommand(CatalogRunner.java:108)\n\tat com.library.runner.CatalogRunner.processCommandSafely(CatalogRunner.java:84)`,
      );
      return {
        ok: false,
        errorType: 'unexpected',
        outputLines: [
          `[UNEXPECTED ERROR] Could not complete command due to an internal error (${message}). The catalog remains active and safe.`,
        ],
      };
    }
  }

  private executeCommand(rawCommand: string): string[] {
    if (!rawCommand || rawCommand.trim().length === 0) {
      throw new ValidationException('command', 'Command must not be blank. Type HELP for usage.');
    }
    const parts = rawCommand.split('|');
    const action = parts[0].trim().toUpperCase();

    switch (action) {
      case 'HELP':
        return [
          'ADD    | <ISBN> | <Title> | <Author> | <Year> | <Copies>',
          'BORROW | <ISBN>',
          'RETURN | <ISBN>',
          'FIND   | <ISBN>',
          'SEARCH | <Keyword>',
          'LIST',
          'DEMO',
        ];
      case 'LIST': {
        const all = this.listAllBooks();
        if (all.length === 0) {
          return ['Catalog is currently empty.'];
        }
        return [
          `Catalog (${all.length} title(s)):`,
          ...all.map(
            (b) => `  - [${b.isbn}] "${b.title}" by ${b.author} (${b.publicationYear}) — ${b.availableCopies}/${b.totalCopies} available`,
          ),
        ];
      }
      case 'ADD': {
        if (parts.length !== 6) {
          throw new ValidationException(
            'ADD',
            'Expected 6 pipe-delimited segments: ADD | <ISBN> | <Title> | <Author> | <Year> | <Copies>',
          );
        }
        const year = InputValidator.parseAndValidateYear(parts[4]);
        const copies = InputValidator.parseAndValidateCopies(parts[5]);
        const added = this.addBook(parts[1].trim(), parts[2].trim(), parts[3].trim(), year, copies);
        return [`[OK] Added: [${added.isbn}] "${added.title}" by ${added.author} (${added.publicationYear}) — ${added.availableCopies}/${added.totalCopies} available`];
      }
      case 'BORROW': {
        if (parts.length !== 2) {
          throw new ValidationException('BORROW', 'Expected format: BORROW | <ISBN>');
        }
        const b = this.borrowBook(parts[1].trim());
        return [`[OK] Checked out: [${b.isbn}] "${b.title}" — ${b.availableCopies}/${b.totalCopies} available`];
      }
      case 'RETURN': {
        if (parts.length !== 2) {
          throw new ValidationException('RETURN', 'Expected format: RETURN | <ISBN>');
        }
        const b = this.returnBook(parts[1].trim());
        return [`[OK] Returned: [${b.isbn}] "${b.title}" — ${b.availableCopies}/${b.totalCopies} available`];
      }
      case 'FIND': {
        if (parts.length !== 2) {
          throw new ValidationException('FIND', 'Expected format: FIND | <ISBN>');
        }
        const b = this.findByIsbn(parts[1].trim());
        return [`[FOUND] [${b.isbn}] "${b.title}" by ${b.author} (${b.publicationYear}) — ${b.availableCopies}/${b.totalCopies} available`];
      }
      case 'SEARCH': {
        if (parts.length !== 2) {
          throw new ValidationException('SEARCH', 'Expected format: SEARCH | <Query>');
        }
        const matches = this.searchByQuery(parts[1]);
        if (matches.length === 0) {
          return [`No books matched query '${parts[1].trim()}'.`];
        }
        return [
          `Matched ${matches.length} book(s):`,
          ...matches.map(
            (b) => `  - [${b.isbn}] "${b.title}" by ${b.author} (${b.publicationYear}) — ${b.availableCopies}/${b.totalCopies} available`,
          ),
        ];
      }
      case 'DEMO': {
        const batch = [
          'ADD | 978-0-596-00920-5 | Head First Design Patterns | Eric Freeman | 2004 | 2',
          'ADD | invalid-isbn | Broken Book | Nobody | 2020 | 1',
          'ADD | 978-0-13-468599-1 | Duplicate Effective Java | Joshua Bloch | 2018 | 1',
          'ADD | 978-0-13-235088-4 | Clean Code | Robert C. Martin | 3099 | 2',
          'BORROW | 978-0-13-468599-1',
          'BORROW | 978-0-13-999999-4',
          'RETURN | 978-0-13-468599-1',
        ];
        const out: string[] = ['Running non-crashing batch demo (7 commands)...'];
        for (const cmd of batch) {
          out.push(`> ${cmd}`);
          const res = this.processCommandSafely(cmd);
          out.push(...res.outputLines);
        }
        return out;
      }
      default:
        throw new ValidationException(
          'command',
          `Unknown command '${action}'. Supported commands: ADD, BORROW, RETURN, FIND, SEARCH, LIST, DEMO, HELP.`,
        );
    }
  }

  private getRequiredBook(normalizedIsbn: string): BookRecord {
    const book = this.books.get(normalizedIsbn);
    if (!book) {
      this.emitLog('WARN', 'com.library.service.LibraryCatalogService', `Catalog lookup failed for missing ISBN ${normalizedIsbn}`);
      throw new BookNotFoundException(normalizedIsbn);
    }
    return book;
  }
}
