import React, { useMemo, useState } from 'react';
import { Check, Copy, FileCode2 } from 'lucide-react';
import { JAVA_PROJECT_FILES, ProjectFileEntry } from '../data/javaProjectFiles';

export const ProjectFilesView: React.FC = () => {
  const [selectedPath, setSelectedPath] = useState<string>(JAVA_PROJECT_FILES[0].path);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const categories = useMemo(() => {
    const groups: Array<{
      name: ProjectFileEntry['category'];
      items: ProjectFileEntry[];
    }> = [
      { name: 'Build & VCS', items: [] },
      { name: 'Logging Config', items: [] },
      { name: 'Main Source', items: [] },
      { name: 'JUnit 5 Tests', items: [] },
    ];
    for (const file of JAVA_PROJECT_FILES) {
      const group = groups.find((g) => g.name === file.category);
      if (group) group.items.push(file);
    }
    return groups;
  }, []);

  const activeFile =
    JAVA_PROJECT_FILES.find((f) => f.path === selectedPath) ?? JAVA_PROJECT_FILES[0];

  const lines = useMemo(() => activeFile.content.split('\n'), [activeFile.content]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedPath(activeFile.path);
      setTimeout(() => setCopiedPath(null), 1500);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[620px]">
      {/* File Tree */}
      <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50/70 p-4 space-y-5 overflow-y-auto max-h-[700px]">
        {categories.map((group) => (
          <div key={group.name}>
            <div className="text-xs font-semibold text-slate-500 mb-2 px-2">
              {group.name}
            </div>
            <div className="space-y-0.5">
              {group.items.map((file) => {
                const isSelected = file.path === activeFile.path;
                const shortName = file.path.split('/').pop() ?? file.path;
                return (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedPath(file.path)}
                    title={file.path}
                    className={`w-full text-left px-2.5 py-1.5 rounded text-xs font-mono flex items-center gap-2 transition-colors ${
                      isSelected
                        ? 'bg-blue-50 text-blue-800 font-medium'
                        : 'text-slate-700 hover:bg-slate-200/60'
                    }`}
                  >
                    <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    <span className="truncate">{shortName}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </aside>

      {/* Source Viewer */}
      <div className="lg:col-span-8 flex flex-col min-w-0">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3 bg-white">
          <div className="font-mono text-xs text-slate-800 truncate">{activeFile.path}</div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs text-slate-400 font-mono tabular-nums">
              {lines.length} lines
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-100 rounded transition-colors whitespace-nowrap"
            >
              {copiedPath === activeFile.path ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy File
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex-1 bg-slate-950 text-slate-100 overflow-auto max-h-[650px] p-4 font-mono text-xs leading-relaxed">
          <table className="w-full border-collapse">
            <tbody>
              {lines.map((line, idx) => (
                <tr key={idx}>
                  <td className="pr-4 text-right select-none text-slate-500 tabular-nums w-10 align-top">
                    {idx + 1}
                  </td>
                  <td className="whitespace-pre text-slate-100">{line}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
