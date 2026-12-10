import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Play,
  Plus,
  RotateCcw,
  Search,
  Terminal,
  Trash2,
} from 'lucide-react';
import { BookRecord, LogEntry, LogLevel, RunnerCommandResult } from '../engine/libraryEngine';

interface CatalogRunnerViewProps {
  books: BookRecord[];
  logs: LogEntry[];
  onRunCommand: (command: string, injectUnexpectedFault?: boolean) => RunnerCommandResult;
  onRunMainArgs: (rawArgs: string) => RunnerCommandResult;
  onBorrow: (isbn: string) => RunnerCommandResult;
  onReturn: (isbn: string) => RunnerCommandResult;
  onClearLogs: () => void;
  onResetDemo: () => void;
}

interface ConsoleEntry {
  id: string;
  command: string;
  result: RunnerCommandResult;
}

export const CatalogRunnerView: React.FC<CatalogRunnerViewProps> = ({
  books,
  logs,
  onRunCommand,
  onRunMainArgs,
  onBorrow,
  onReturn,
  onClearLogs,
  onResetDemo,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'available' | 'checked_out'>('all');
  const [logLevelFilter, setLogLevelFilter] = useState<'ALL' | LogLevel>('ALL');

  const [isbn, setIsbn] = useState('978-0-596-00920-5');
  const [title, setTitle] = useState('Head First Design Patterns');
  const [author, setAuthor] = useState('Eric Freeman');
  const [year, setYear] = useState('2004');
  const [copies, setCopies] = useState('2');
  const [formFeedback, setFormFeedback] = useState<RunnerCommandResult | null>(null);

  const [commandInput, setCommandInput] = useState('DEMO');
  const [cliArgsInput, setCliArgsInput] = useState('--cmd="LIST" --seed=true');
  const [consoleHistory, setConsoleHistory] = useState<ConsoleEntry[]>([]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return books.filter((book) => {
      if (availabilityFilter === 'available' && book.availableCopies <= 0) return false;
      if (availabilityFilter === 'checked_out' && book.availableCopies > 0) return false;
      if (!q) return true;
      return (
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.isbn.toLowerCase().includes(q)
      );
    });
  }, [books, searchQuery, availabilityFilter]);

  const filteredLogs = useMemo(() => {
    if (logLevelFilter === 'ALL') return logs;
    return logs.filter((entry) => entry.level === logLevelFilter);
  }, [logs, logLevelFilter]);

  const totalCopiesCount = useMemo(
    () => books.reduce((sum, b) => sum + b.totalCopies, 0),
    [books],
  );
  const availableCopiesCount = useMemo(
    () => books.reduce((sum, b) => sum + b.availableCopies, 0),
    [books],
  );
  const warnAndErrorCount = useMemo(
    () => logs.filter((l) => l.level === 'WARN' || l.level === 'ERROR').length,
    [logs],
  );

  const executeAndRecord = (cmd: string, injectFault = false): RunnerCommandResult => {
    const result = onRunCommand(cmd, injectFault);
    setConsoleHistory((prev) => [
      { id: `${Date.now()}-${Math.random()}`, command: injectFault ? `${cmd} [FAULT INJECTED]` : cmd, result },
      ...prev.slice(0, 19),
    ]);
    return result;
  };

  const executeMainArgsAndRecord = (rawArgs: string): RunnerCommandResult => {
    const result = onRunMainArgs(rawArgs);
    setConsoleHistory((prev) => [
      {
        id: `${Date.now()}-${Math.random()}`,
        command: `java LibraryAppMain ${rawArgs}`.trim(),
        result,
      },
      ...prev.slice(0, 19),
    ]);
    return result;
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = `ADD | ${isbn} | ${title} | ${author} | ${year} | ${copies}`;
    const res = executeAndRecord(cmd);
    setFormFeedback(res);
  };

  const handleFaultPreset = (
    preset: 'invalid_isbn' | 'duplicate_isbn' | 'future_year' | 'runtime_fault',
  ) => {
    if (preset === 'invalid_isbn') {
      const cmd = 'ADD | bad-isbn-123 | Invalid Entry | Test Author | 2020 | 1';
      setFormFeedback(executeAndRecord(cmd));
    } else if (preset === 'duplicate_isbn') {
      const cmd = 'ADD | 978-0-13-468599-1 | Effective Java Duplicate | Joshua Bloch | 2018 | 1';
      setFormFeedback(executeAndRecord(cmd));
    } else if (preset === 'future_year') {
      const cmd = 'ADD | 978-0-321-35668-0 | Future Edition | Joshua Bloch | 3099 | 2';
      setFormFeedback(executeAndRecord(cmd));
    } else {
      const cmd = 'FIND | 978-0-13-468599-1';
      setFormFeedback(executeAndRecord(cmd, true));
    }
  };

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commandInput.trim()) {
      executeAndRecord('');
      return;
    }
    executeAndRecord(commandInput);
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">Cataloged Titles</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {books.length}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">Copies Available</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {availableCopiesCount} <span className="text-sm font-normal text-slate-400">/ {totalCopiesCount}</span>
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">Caught Warnings &amp; Errors</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {warnAndErrorCount}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">Logback Events</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {logs.length}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Catalog + Validation Form */}
        <div className="xl:col-span-7 space-y-6">
          {/* Catalog Inventory Table */}
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Library Catalog</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Backed by strict upfront ISBN normalization and copy-count invariants
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onResetDemo}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Seed Data
                </button>
              </div>
            </div>

            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search title, author, or ISBN..."
                  className="w-full pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>

              <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-md self-start sm:self-auto">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'available', label: 'Available' },
                    { id: 'checked_out', label: 'Checked Out' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAvailabilityFilter(tab.id)}
                    className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                      availabilityFilter === tab.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredBooks.length === 0 ? (
              <div className="p-8 text-center">
                <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-700">No books match your filter</p>
                <p className="text-xs text-slate-500 mt-1">
                  Adjust the search query or add a new entry below.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-slate-50/40">
                      <th className="py-2.5 px-4">ISBN</th>
                      <th className="py-2.5 px-4">Title &amp; Author</th>
                      <th className="py-2.5 px-4 text-right">Year</th>
                      <th className="py-2.5 px-4 text-right">Copies</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {filteredBooks.map((book) => {
                      const available = book.availableCopies > 0;
                      return (
                        <tr key={book.isbn} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                            {book.isbn}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-slate-900">{book.title}</div>
                            <div className="text-xs text-slate-500">{book.author}</div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-xs text-slate-600 tabular-nums">
                            {book.publicationYear}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-xs text-slate-900 tabular-nums whitespace-nowrap">
                            {book.availableCopies} / {book.totalCopies}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={`text-xs font-medium ${
                                available ? 'text-emerald-700' : 'text-amber-700'
                              }`}
                            >
                              {available ? 'Available' : 'Checked Out'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setFormFeedback(onBorrow(book.isbn))}
                                className="px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-100 rounded transition-colors"
                              >
                                Borrow
                              </button>
                              <button
                                type="button"
                                onClick={() => setFormFeedback(onReturn(book.isbn))}
                                className="px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-100 rounded transition-colors"
                              >
                                Return
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Strict Upfront Validation Form & Fault Scenarios */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Register Book &amp; Test Validation
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  All fields are validated upfront before catalog state is touched
                </p>
              </div>
            </div>

            <form onSubmit={handleFormSubmit} className="grid grid-cols-1 sm:grid-cols-6 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">ISBN-10 or ISBN-13</label>
                <input
                  type="text"
                  value={isbn}
                  onChange={(e) => setIsbn(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm font-mono bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  placeholder="978-0-596-00920-5"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs font-medium text-slate-700 mb-1">Book Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  placeholder="Title"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1">Author</label>
                <input
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  placeholder="Author name"
                />
              </div>
              <div className="sm:col-span-1">
                <label className="block text-xs font-medium text-slate-700 mb-1">Year</label>
                <input
                  type="text"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="sm:col-span-1">
                <label className="block text-xs font-medium text-slate-700 mb-1">Copies</label>
                <input
                  type="text"
                  value={copies}
                  onChange={(e) => setCopies(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="sm:col-span-1 flex items-end">
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  Add
                </button>
              </div>
            </form>

            {formFeedback && (
              <div
                className={`p-3 rounded-md border text-xs flex items-start gap-2 ${
                  formFeedback.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                {formFeedback.ok ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                )}
                <div className="font-mono leading-relaxed break-words">
                  {formFeedback.outputLines.join(' ')}
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500 mr-1">
                Trigger Non-Crashing Error Scenarios:
              </span>
              <button
                type="button"
                onClick={() => handleFaultPreset('invalid_isbn')}
                className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap"
              >
                Invalid ISBN
              </button>
              <button
                type="button"
                onClick={() => handleFaultPreset('duplicate_isbn')}
                className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap"
              >
                Duplicate ISBN
              </button>
              <button
                type="button"
                onClick={() => handleFaultPreset('future_year')}
                className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap"
              >
                Year 3099
              </button>
              <button
                type="button"
                onClick={() => handleFaultPreset('runtime_fault')}
                className="px-2.5 py-1 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded transition-colors whitespace-nowrap"
              >
                Simulate Runtime Exception
              </button>
            </div>
          </section>
        </div>

        {/* Right Column: CLI Runner + SLF4J Rolling Logs */}
        <div className="xl:col-span-5 space-y-6">
          {/* CatalogRunner Console */}
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-slate-600" />
                <h2 className="text-base font-semibold text-slate-900">CatalogRunner Console</h2>
              </div>
              <button
                type="button"
                onClick={() => executeAndRecord('DEMO')}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="w-3 h-3" />
                Run Batch Demo
              </button>
            </div>

            <form onSubmit={handleCommandSubmit} className="p-3 border-b border-slate-200 bg-slate-50 flex gap-2">
              <input
                type="text"
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                placeholder="e.g. BORROW | 978-0-13-468599-1"
                className="flex-1 min-w-0 px-3 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded transition-colors whitespace-nowrap shrink-0"
              >
                Execute
              </button>
            </form>

            <div className="p-3 border-b border-slate-200 bg-white space-y-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  executeMainArgsAndRecord(cliArgsInput);
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={cliArgsInput}
                  onChange={(e) => setCliArgsInput(e.target.value)}
                  placeholder='--cmd="LIST" or --max-commands=999'
                  className="flex-1 min-w-0 px-3 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded transition-colors whitespace-nowrap shrink-0"
                >
                  Run CLI Args
                </button>
              </form>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-500">CLI Arg Tests:</span>
                <button
                  type="button"
                  onClick={() => executeMainArgsAndRecord('--max-commands=999')}
                  className="px-2 py-0.5 text-[11px] font-mono text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                >
                  --max-commands=999
                </button>
                <button
                  type="button"
                  onClick={() => executeMainArgsAndRecord('--cmd')}
                  className="px-2 py-0.5 text-[11px] font-mono text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                >
                  --cmd (missing)
                </button>
                <button
                  type="button"
                  onClick={() => executeMainArgsAndRecord('--mode=invalid')}
                  className="px-2 py-0.5 text-[11px] font-mono text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                >
                  --mode=invalid
                </button>
              </div>
            </div>

            <div className="bg-slate-950 text-slate-100 p-3 font-mono text-xs h-56 overflow-y-auto space-y-2.5">
              {consoleHistory.length === 0 ? (
                <div className="text-slate-400 leading-relaxed">
                  Ready. Click &ldquo;Run Batch Demo&rdquo; or enter a command such as{' '}
                  <span className="text-slate-200">LIST</span>,{' '}
                  <span className="text-slate-200">SEARCH | Java</span>, or{' '}
                  <span className="text-slate-200">BORROW | 978-0-13-468599-1</span>.
                </div>
              ) : (
                consoleHistory.map((item) => (
                  <div key={item.id} className="border-b border-slate-800/80 pb-2 last:border-b-0">
                    <div className="text-sky-400">library&gt; {item.command}</div>
                    {item.result.outputLines.map((line, idx) => (
                      <div
                        key={idx}
                        className={`mt-0.5 whitespace-pre-wrap break-words ${
                          item.result.ok ? 'text-slate-200' : 'text-amber-300'
                        }`}
                      >
                        {line}
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>
          </section>

          {/* SLF4J + Logback Rolling Log Stream */}
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">SLF4J + Logback Stream</h2>
                <p className="text-xs text-slate-500 font-mono mt-0.5">logs/library-app.log</p>
              </div>
              <button
                type="button"
                onClick={onClearLogs}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Rotate Log
              </button>
            </div>

            <div className="px-3 py-2 border-b border-slate-200 bg-slate-50 flex items-center gap-1">
              {(['ALL', 'INFO', 'WARN', 'ERROR', 'DEBUG'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLogLevelFilter(lvl)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    logLevelFilter === lvl
                      ? 'bg-white text-slate-900 border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto font-mono text-xs">
              {filteredLogs.map((entry) => (
                <div key={entry.id} className="p-3 hover:bg-slate-50">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-slate-400 tabular-nums">{entry.timestamp}</span>
                    <span className="text-slate-500">[{entry.thread}]</span>
                    <span
                      className={`font-semibold ${
                        entry.level === 'ERROR'
                          ? 'text-red-700'
                          : entry.level === 'WARN'
                          ? 'text-amber-700'
                          : entry.level === 'DEBUG'
                          ? 'text-slate-500'
                          : 'text-emerald-700'
                      }`}
                    >
                      {entry.level}
                    </span>
                    <span className="text-slate-600 truncate max-w-[220px]">{entry.logger}</span>
                  </div>
                  <div className="mt-1 text-slate-800 break-words">{entry.message}</div>
                  {entry.stackTrace && (
                    <pre className="mt-1.5 p-2 bg-red-50 text-red-900 rounded text-[11px] overflow-x-auto">
                      {entry.stackTrace}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
