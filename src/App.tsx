import { useCallback, useRef, useState } from 'react';
import {
  BookMarked,
  Download,
  FileCode2,
  FlaskConical,
  Menu,
  Terminal,
  Wrench,
  X,
} from 'lucide-react';
import { CatalogRunnerView } from './components/CatalogRunnerView';
import { ProjectFilesView } from './components/ProjectFilesView';
import { SetupGuideView } from './components/SetupGuideView';
import { TestSuiteView } from './components/TestSuiteView';
import { JAVA_PROJECT_FILES } from './data/javaProjectFiles';
import { runAllMirrorUnitTests, UnitTestResult } from './engine/junitMirrorSuite';
import {
  BookRecord,
  LibraryCatalogEngine,
  LogEntry,
  RunnerCommandResult,
} from './engine/libraryEngine';
import { buildZipBlob } from './utils/zipBuilder';

type WorkspaceTab = 'catalog' | 'tests' | 'files' | 'guide';

const NAV_ITEMS: Array<{ id: WorkspaceTab; label: string; icon: typeof Terminal }> = [
  { id: 'catalog', label: 'Catalog & Runner', icon: Terminal },
  { id: 'tests', label: 'JUnit 5 Suite', icon: FlaskConical },
  { id: 'files', label: 'Project Files', icon: FileCode2 },
  { id: 'guide', label: 'IntelliJ & Git Guide', icon: Wrench },
];

export default function App() {
  const engineRef = useRef<LibraryCatalogEngine>(new LibraryCatalogEngine(true));
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('catalog');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [books, setBooks] = useState<BookRecord[]>(() => engineRef.current.listAllBooks());
  const [logs, setLogs] = useState<LogEntry[]>(() => engineRef.current.getLogs());
  const [testResults, setTestResults] = useState<UnitTestResult[]>(() => runAllMirrorUnitTests());

  const syncEngineState = useCallback(() => {
    setBooks(engineRef.current.listAllBooks());
    setLogs(engineRef.current.getLogs());
  }, []);

  const handleRunCommand = useCallback(
    (command: string, injectUnexpectedFault = false): RunnerCommandResult => {
      const result = engineRef.current.processCommandSafely(command, injectUnexpectedFault);
      syncEngineState();
      return result;
    },
    [syncEngineState],
  );

  const handleRunMainArgs = useCallback(
    (rawArgs: string): RunnerCommandResult => {
      const result = engineRef.current.runMainWithArgs(rawArgs);
      syncEngineState();
      return result;
    },
    [syncEngineState],
  );

  const handleBorrow = useCallback(
    (isbn: string): RunnerCommandResult => {
      return handleRunCommand(`BORROW | ${isbn}`);
    },
    [handleRunCommand],
  );

  const handleReturn = useCallback(
    (isbn: string): RunnerCommandResult => {
      return handleRunCommand(`RETURN | ${isbn}`);
    },
    [handleRunCommand],
  );

  const handleClearLogs = useCallback(() => {
    engineRef.current.clearLogs();
    syncEngineState();
  }, [syncEngineState]);

  const handleResetDemo = useCallback(() => {
    engineRef.current = new LibraryCatalogEngine(true);
    syncEngineState();
  }, [syncEngineState]);

  const handleRunAllTests = useCallback(() => {
    setTestResults(runAllMirrorUnitTests());
  }, []);

  const handleDownloadProjectZip = useCallback(() => {
    const zipBlob = buildZipBlob(
      JAVA_PROJECT_FILES.map((file) => ({
        path: `library-management-system/${file.path}`,
        content: file.content,
      })),
    );
    const url = URL.createObjectURL(zipBlob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'library-management-system.zip';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, []);

  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Sidebar Navigation (Desktop) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200">
        <div className="h-14 px-5 border-b border-slate-200 flex items-center gap-2.5">
          <BookMarked className="w-5 h-5 text-blue-700 shrink-0" />
          <span className="text-sm font-semibold tracking-tight text-slate-900 whitespace-nowrap">
            Library Tooling
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.id === activeTab;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-md transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white font-medium'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
          <div className="font-medium text-slate-700">JDK 21 · Maven &amp; Gradle</div>
          <div>SLF4J 2.0 + Logback 1.5</div>
          <div>JUnit Jupiter 5.11</div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on left, 1 primary action on right */}
        <header className="h-14 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-md border border-slate-200"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-500 hidden sm:inline">Library Management System</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-semibold text-slate-900 truncate">{activeNav.label}</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadProjectZip}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Download Project (.zip)
          </button>
        </header>

        {/* Mobile Navigation Bar */}
        {mobileMenuOpen && (
          <nav className="lg:hidden bg-white border-b border-slate-200 px-4 py-2 flex flex-wrap gap-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = item.id === activeTab;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                    active ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}

        {/* Viewport */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1400px] w-full mx-auto">
          {activeTab === 'catalog' && (
            <CatalogRunnerView
              books={books}
              logs={logs}
              onRunCommand={handleRunCommand}
              onRunMainArgs={handleRunMainArgs}
              onBorrow={handleBorrow}
              onReturn={handleReturn}
              onClearLogs={handleClearLogs}
              onResetDemo={handleResetDemo}
            />
          )}
          {activeTab === 'tests' && (
            <TestSuiteView results={testResults} onRunAll={handleRunAllTests} />
          )}
          {activeTab === 'files' && <ProjectFilesView />}
          {activeTab === 'guide' && <SetupGuideView />}
        </main>
      </div>
    </div>
  );
}
