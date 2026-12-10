import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CommandBlockProps {
  label: string;
  command: string;
}

const CommandBlock: React.FC<CommandBlockProps> = ({ label, command }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="border border-slate-200 rounded-md overflow-hidden bg-white">
      <div className="px-3 py-2 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-700">{label}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="p-3 text-xs font-mono text-slate-900 overflow-x-auto">{command}</pre>
    </div>
  );
};

export const SetupGuideView: React.FC = () => {
  return (
    <div className="space-y-6 max-w-4xl">
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            01. IntelliJ IDEA Project Setup (Maven or Gradle)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Import either <span className="font-mono">pom.xml</span> or <span className="font-mono">build.gradle</span> as a project so Java 21, SLF4J, Logback, and JUnit 5 resolve automatically.
          </p>
        </div>

        <ol className="space-y-2.5 text-sm text-slate-700 list-decimal list-inside">
          <li>
            Choose <span className="font-medium text-slate-900">File &rarr; Open...</span> and select{' '}
            <span className="font-mono text-xs text-slate-900">pom.xml</span> or{' '}
            <span className="font-mono text-xs text-slate-900">build.gradle</span>, then click{' '}
            <span className="font-medium text-slate-900">Open as Project</span>.
          </li>
          <li>
            Open <span className="font-medium text-slate-900">File &rarr; Project Structure &rarr; Project</span> and set{' '}
            <span className="font-medium text-slate-900">SDK</span> and{' '}
            <span className="font-medium text-slate-900">Language level</span> to{' '}
            <span className="font-mono text-xs text-slate-900">Java 21</span>.
          </li>
          <li>
            Click <span className="font-medium text-slate-900">Reload All Maven Projects</span> or{' '}
            <span className="font-medium text-slate-900">Reload All Gradle Projects</span> in the right-hand tool window.
          </li>
          <li>
            Run <span className="font-mono text-xs text-slate-900">com.library.LibraryAppMain</span> directly from the editor gutter (pass{' '}
            <span className="font-mono text-xs text-slate-900">--demo</span> or{' '}
            <span className="font-mono text-xs text-slate-900">--cmd=&quot;LIST&quot;</span> under Program Arguments).
          </li>
        </ol>
      </section>

      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            02. Maven, Gradle &amp; Git CLI Commands
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Verified <span className="font-mono">.gitignore</span> excludes{' '}
            <span className="font-mono">target/</span>, <span className="font-mono">build/</span>,{' '}
            <span className="font-mono">.idea/</span>, <span className="font-mono">*.iml</span>, and{' '}
            <span className="font-mono">logs/</span>.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <CommandBlock label="Maven: Run JUnit 5 Tests" command="mvn test" />
          <CommandBlock label="Gradle: Run JUnit 5 Tests" command="gradle test" />
          <CommandBlock
            label="Maven: Run Demo Batch"
            command='mvn compile exec:java -Dexec.args="--demo"'
          />
          <CommandBlock
            label="Gradle: Run Demo Batch"
            command='gradle run --args="--demo"'
          />
          <CommandBlock
            label="Gradle: Single CLI Command"
            command='gradle run --args="--seed=false --cmd=\"LIST\""'
          />
          <CommandBlock
            label="Verify Git Ignored Artifacts"
            command="git status --ignored"
          />
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-6 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            03. Key Tooling &amp; Architecture Choices
          </h2>
        </div>
        <div className="divide-y divide-slate-200 text-sm">
          <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2">
            <div className="font-medium text-slate-900">CLI Argument Validation</div>
            <div className="md:col-span-2 text-slate-600">
              <span className="font-mono text-xs text-slate-800">CliArgumentParser</span> validates{' '}
              <span className="font-mono text-xs text-slate-800">--mode</span>,{' '}
              <span className="font-mono text-xs text-slate-800">--cmd</span>,{' '}
              <span className="font-mono text-xs text-slate-800">--seed</span>, and{' '}
              <span className="font-mono text-xs text-slate-800">--max-commands</span> upfront. Missing, malformed, or out-of-range arguments log <span className="font-mono text-xs text-slate-800">WARN</span> and return status <span className="font-mono text-xs text-slate-800">1</span> without crashing.
            </div>
          </div>
          <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2">
            <div className="font-medium text-slate-900">Upfront InputValidator</div>
            <div className="md:col-span-2 text-slate-600">
              Normalizes hyphens/whitespace and verifies ISBN-10/13 check digits, publication year bounds (1450..current+1), and copy counts before mutating catalog state.
            </div>
          </div>
          <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2">
            <div className="font-medium text-slate-900">Non-Crashing Command Boundary</div>
            <div className="md:col-span-2 text-slate-600">
              <span className="font-mono text-xs text-slate-800">CatalogRunner.processCommandSafely</span> isolates{' '}
              <span className="font-mono text-xs text-slate-800">ValidationException</span>,{' '}
              <span className="font-mono text-xs text-slate-800">LibraryException</span>, and unexpected{' '}
              <span className="font-mono text-xs text-slate-800">RuntimeException</span> so bad input never terminates the session.
            </div>
          </div>
          <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2">
            <div className="font-medium text-slate-900">SLF4J + Logback Verification</div>
            <div className="md:col-span-2 text-slate-600">
              Dual console and <span className="font-mono text-xs text-slate-800">SizeAndTimeBasedRollingPolicy</span> file appenders write to{' '}
              <span className="font-mono text-xs text-slate-800">logs/library-app.log</span>, while{' '}
              <span className="font-mono text-xs text-slate-800">LibraryAppMainTest</span> uses Logback{' '}
              <span className="font-mono text-xs text-slate-800">ListAppender</span> to assert actual log events.
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            04. CI Pipeline &amp; Runnable JAR Packaging
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Automated in <span className="font-mono">.github/workflows/ci.yml</span> on every push and pull request across Maven and Gradle.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <CommandBlock label="Maven: Package Runnable JAR" command="mvn clean package" />
          <CommandBlock
            label="Run Maven Uber-JAR"
            command="java -jar target/library-management-system-1.0.0.jar --demo"
          />
          <CommandBlock label="Gradle: Package Runnable JAR" command="gradle runnableJar" />
          <CommandBlock
            label="Run Gradle Uber-JAR"
            command="java -jar build/libs/library-management-system-1.0.0-all.jar --demo"
          />
        </div>
      </section>
    </div>
  );
};
