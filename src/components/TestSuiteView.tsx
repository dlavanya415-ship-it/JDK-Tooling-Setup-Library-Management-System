import React, { useMemo, useState } from 'react';
import { CheckCircle2, Play, XCircle } from 'lucide-react';
import { UnitTestResult } from '../engine/junitMirrorSuite';

interface TestSuiteViewProps {
  results: UnitTestResult[];
  onRunAll: () => void;
}

export const TestSuiteView: React.FC<TestSuiteViewProps> = ({ results, onRunAll }) => {
  const [suiteFilter, setSuiteFilter] = useState<'ALL' | UnitTestResult['suite']>('ALL');

  const filteredResults = useMemo(() => {
    if (suiteFilter === 'ALL') return results;
    return results.filter((r) => r.suite === suiteFilter);
  }, [results, suiteFilter]);

  const passedCount = results.filter((r) => r.passed).length;
  const failedCount = results.length - passedCount;
  const totalTimeMs = results.reduce((sum, r) => sum + r.durationMs, 0).toFixed(2);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Automated JUnit 5 Verification Suite
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Live browser mirror executing every assertion defined in{' '}
            <span className="font-mono text-slate-700">src/test/java/com/library/**</span>
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-xs text-slate-600 font-mono tabular-nums">
            <span className="text-emerald-700 font-semibold">{passedCount} passed</span>
            <span className="mx-1.5 text-slate-300">·</span>
            <span className={failedCount > 0 ? 'text-red-700 font-semibold' : 'text-slate-500'}>
              {failedCount} failed
            </span>
            <span className="mx-1.5 text-slate-300">·</span>
            <span>{totalTimeMs} ms</span>
          </div>

          <button
            type="button"
            onClick={onRunAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5" />
            Run All Tests
          </button>
        </div>
      </div>

      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-md overflow-x-auto max-w-full">
            {(
              [
                'ALL',
                'CliArgumentParserTest',
                'LibraryAppMainTest',
                'InputValidatorTest',
                'LibraryCatalogServiceTest',
                'CatalogRunnerTest',
              ] as const
            ).map((suite) => (
              <button
                key={suite}
                type="button"
                onClick={() => setSuiteFilter(suite)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  suiteFilter === suite
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {suite === 'ALL' ? 'All Test Classes' : suite}
              </button>
            ))}
          </div>
          <span className="text-xs font-mono text-slate-500">mvn test · gradle test</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-slate-50/40">
                <th className="py-2.5 px-4 w-24">Result</th>
                <th className="py-2.5 px-4">Test Class</th>
                <th className="py-2.5 px-4">Test Case &amp; Verified Behavior</th>
                <th className="py-2.5 px-4 text-right w-24">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredResults.map((test) => (
                <tr key={test.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-mono font-semibold ${
                        test.passed ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {test.passed ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" />
                      )}
                      {test.passed ? 'PASS' : 'FAIL'}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                    {test.suite}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{test.name}</div>
                    <div className="text-xs font-mono text-slate-500 mt-0.5 break-words">
                      {test.passed ? test.assertionSummary : test.failureReason}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {test.durationMs.toFixed(2)} ms
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
