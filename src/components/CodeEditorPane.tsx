import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  FileJson,
  Package,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  ARDUINO_AUTOCOMPLETE,
  AutocompleteSuggestion,
  formatArduinoCode,
  tokenizeArduinoLine,
} from '../engine/codeUtils';
import { LIBRARY_CATALOG } from '../data/libraries';
import { DiagramData } from '../types/simulator';

interface CodeEditorPaneProps {
  code: string;
  onCodeChange: (next: string) => void;
  diagram: DiagramData;
  onApplyDiagram: (next: DiagramData) => void;
  installedLibs: string[];
  onToggleLib: (id: string) => void;
  onInsertInclude: (header: string) => void;
  error: string | null;
  errorLine: number | null;
  onToast: (msg: string) => void;
}

type EditorTab = 'sketch' | 'diagram' | 'libs';

const TOKEN_COLOR: Record<string, string> = {
  plain: 'var(--text-primary)',
  comment: 'var(--code-comment)',
  string: 'var(--code-string)',
  number: 'var(--code-number)',
  keyword: 'var(--code-keyword)',
  type: 'var(--code-type)',
  function: 'var(--code-function)',
  preproc: 'var(--code-preproc)',
  const: 'var(--code-const)',
};

export const CodeEditorPane: React.FC<CodeEditorPaneProps> = ({
  code,
  onCodeChange,
  diagram,
  onApplyDiagram,
  installedLibs,
  onToggleLib,
  onInsertInclude,
  error,
  errorLine,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<EditorTab>('sketch');
  const [copied, setCopied] = useState(false);
  const [libSearch, setLibSearch] = useState('');
  const [diagramDraft, setDiagramDraft] = useState<string>('');
  const [diagramEditing, setDiagramEditing] = useState(false);
  const [diagramError, setDiagramError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<AutocompleteSuggestion[]>([]);
  const [selectedSug, setSelectedSug] = useState(0);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  const diagramText = useMemo(() => JSON.stringify(diagram, null, 2), [diagram]);
  const currentCode = activeTab === 'diagram' ? (diagramEditing ? diagramDraft : diagramText) : code;
  const lines = useMemo(() => code.split('\n'), [code]);

  const highlightedLines = useMemo(() => {
    return lines.map((line) => tokenizeArduinoLine(line));
  }, [lines]);

  const filteredLibs = useMemo(() => {
    const q = libSearch.trim().toLowerCase();
    return LIBRARY_CATALOG.filter(
      (l) =>
        !q ||
        l.name.toLowerCase().includes(q) ||
        l.description.toLowerCase().includes(q) ||
        l.header.toLowerCase().includes(q)
    );
  }, [libSearch]);

  const syncScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (highlightRef.current) {
      highlightRef.current.scrollTop = ta.scrollTop;
      highlightRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const updateAutocomplete = (value: string, caret: number) => {
    const before = value.slice(0, caret);
    const match = before.match(/([A-Za-z_][A-Za-z0-9_.]*)$/);
    if (!match || match[1].length < 2) {
      setSuggestions([]);
      return;
    }
    const prefix = match[1].toLowerCase();
    const hits = ARDUINO_AUTOCOMPLETE.filter((s) => {
      const lbl = s.label.toLowerCase();
      return lbl.startsWith(prefix) || (prefix.length >= 3 && lbl.includes(prefix));
    })
      .filter((s) => s.label.toLowerCase() !== prefix)
      .slice(0, 7);
    setSuggestions(hits);
    setSelectedSug(0);
  };

  const acceptSuggestion = (sug: AutocompleteSuggestion) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const caret = ta.selectionStart;
    const before = code.slice(0, caret);
    const after = code.slice(caret);
    const replaced = before.replace(/([A-Za-z_][A-Za-z0-9_.]*)$/, sug.insertText);
    onCodeChange(replaced + after);
    setSuggestions([]);
    window.requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(replaced.length, replaced.length);
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (suggestions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedSug((i) => (i + 1) % suggestions.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedSug((i) => (i - 1 + suggestions.length) % suggestions.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        acceptSuggestion(suggestions[selectedSug]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setSuggestions([]);
        return;
      }
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = e.currentTarget;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const next = `${code.slice(0, start)}  ${code.slice(end)}`;
      onCodeChange(next);
      window.requestAnimationFrame(() => {
        ta.setSelectionRange(start + 2, start + 2);
      });
    } else if ((e.ctrlKey || e.metaKey) && e.code === 'Space') {
      e.preventDefault();
      updateAutocomplete(code, e.currentTarget.selectionStart);
    }
  };

  const handleFormat = () => {
    if (activeTab === 'sketch') {
      onCodeChange(formatArduinoCode(code));
      onToast('Formatted sketch.ino');
    } else if (activeTab === 'diagram') {
      try {
        const parsed = JSON.parse(currentCode);
        const pretty = JSON.stringify(parsed, null, 2);
        setDiagramDraft(pretty);
        setDiagramEditing(true);
        setDiagramError(null);
        onToast('Formatted diagram.json');
      } catch (err) {
        setDiagramError(err instanceof Error ? err.message : 'Invalid JSON');
      }
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentCode);
      setCopied(true);
      onToast(`Copied ${activeTab === 'diagram' ? 'diagram.json' : 'sketch.ino'}`);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      onToast('Clipboard permission unavailable');
    }
  };

  const handleApplyDiagram = () => {
    try {
      const parsed = JSON.parse(diagramDraft) as DiagramData;
      if (!Array.isArray(parsed.parts) || !Array.isArray(parsed.connections)) {
        throw new Error('diagram.json must include "parts" and "connections" arrays.');
      }
      setDiagramError(null);
      setDiagramEditing(false);
      onApplyDiagram(parsed);
      onToast('Applied diagram.json to canvas');
    } catch (err) {
      setDiagramError(err instanceof Error ? err.message : 'Invalid JSON');
    }
  };

  return (
    <section
      className="h-full flex flex-col min-w-0 border-r"
      style={{
        backgroundColor: 'var(--bg-editor)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Tabs + Editor Toolbar */}
      <div
        className="h-9 shrink-0 flex items-center justify-between border-b pr-2"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {/* File Tabs */}
        <div className="flex items-center h-full overflow-x-auto no-scrollbar">
          {[
            { id: 'sketch' as const, label: 'sketch.ino', icon: Sparkles },
            { id: 'diagram' as const, label: 'diagram.json', icon: FileJson },
            { id: 'libs' as const, label: 'Library Manager', icon: Package },
          ].map((t) => {
            const active = activeTab === t.id;
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setActiveTab(t.id);
                  if (t.id === 'diagram' && !diagramEditing) {
                    setDiagramDraft(diagramText);
                  }
                }}
                className="h-full px-3 flex items-center gap-1.5 text-[12px] font-medium whitespace-nowrap border-b-2 transition-colors"
                style={{
                  borderColor: active ? 'var(--accent-lime)' : 'transparent',
                  backgroundColor: active ? 'var(--bg-editor)' : 'transparent',
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: active ? 'var(--accent-lime)' : undefined }} />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Format & Copy Actions */}
        {activeTab !== 'libs' && (
          <div className="flex items-center gap-1 shrink-0 pl-2">
            <button
              type="button"
              onClick={handleFormat}
              className="btn-ghost-tactile h-6 px-2.5 rounded-lg flex items-center gap-1 text-[11px] font-medium border hover:bg-[var(--bg-hover)] active:scale-95"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
              title="Format code"
              aria-label="Format code"
            >
              <Wand2 className="w-3 h-3" />
              <span className="hidden sm:inline">Format</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="btn-ghost-tactile h-6 px-2.5 rounded-lg flex items-center gap-1 text-[11px] font-medium border hover:bg-[var(--bg-hover)] active:scale-95"
              style={{
                borderColor: 'var(--border-subtle)',
                color: copied ? 'var(--accent-lime)' : 'var(--text-secondary)',
              }}
              title="Copy code"
              aria-label="Copy code"
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Tab Body */}
      {activeTab === 'sketch' && (
        <div className="relative flex-1 flex min-h-0 overflow-hidden">
          {/* Line numbers gutter */}
          <div
            ref={gutterRef}
            className="w-11 shrink-0 py-3 pr-2.5 text-right font-mono-code text-[13px] leading-[21px] select-none overflow-hidden border-r"
            style={{
              backgroundColor: 'var(--bg-panel)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            {lines.map((_, i) => {
              const isErr = errorLine === i + 1;
              return (
                <div
                  key={i}
                  className={isErr ? 'font-bold pr-1 -mr-2.5' : ''}
                  style={
                    isErr
                      ? {
                          color: '#FFFCFC',
                          backgroundColor: '#E03B16',
                        }
                      : undefined
                  }
                >
                  {i + 1}
                </div>
              );
            })}
          </div>

          {/* Highlighted pre + transparent textarea */}
          <div className="relative flex-1 min-w-0 overflow-hidden">
            <pre
              ref={highlightRef}
              aria-hidden="true"
              className="font-mono-code text-[13px] leading-[21px] m-0 py-3 px-0 absolute inset-0 overflow-hidden pointer-events-none whitespace-pre"
              style={{ tabSize: 2 }}
            >
              {highlightedLines.map((tokens, lineIdx) => {
                const isErr = errorLine === lineIdx + 1;
                return (
                  <div
                    key={lineIdx}
                    className="min-h-[21px] px-3.5"
                    style={
                      isErr
                        ? {
                            backgroundColor: 'rgba(224, 59, 22, 0.22)',
                            boxShadow: 'inset 3px 0 0 #E03B16',
                          }
                        : undefined
                    }
                  >
                    {tokens.length === 0 ? ' ' : tokens.map((tok, ti) => (
                      <span key={ti} style={{ color: TOKEN_COLOR[tok.kind] }}>
                        {tok.text}
                      </span>
                    ))}
                  </div>
                );
              })}
            </pre>

            <textarea
              ref={textareaRef}
              value={code}
              onChange={(e) => {
                onCodeChange(e.target.value);
                updateAutocomplete(e.target.value, e.target.selectionStart);
              }}
              onScroll={syncScroll}
              onKeyDown={handleKeyDown}
              onBlur={() => window.setTimeout(() => setSuggestions([]), 120)}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              autoComplete="off"
              className="code-editor-textarea font-mono-code text-[13px] leading-[21px] m-0 py-3 px-3.5 absolute inset-0 w-full h-full resize-none outline-none overflow-auto whitespace-pre"
              style={{ tabSize: 2 }}
              aria-label="Arduino sketch.ino editor"
            />

            {/* Autocomplete popup */}
            {suggestions.length > 0 && (
              <div
                className="animate-fade-slide-in absolute left-4 bottom-3 w-72 rounded-2xl border p-1 z-20"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-strong)',
                  boxShadow: 'var(--shadow-float)',
                }}
              >
                {suggestions.map((sug, i) => (
                  <button
                    key={sug.label}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      acceptSuggestion(sug);
                    }}
                    className="w-full px-3 py-1.5 rounded-xl text-left flex items-center justify-between gap-2 text-[11.5px] transition-colors"
                    style={{
                      backgroundColor: i === selectedSug ? 'var(--bg-hover)' : 'transparent',
                    }}
                  >
                    <span className="font-mono-code font-semibold" style={{ color: 'var(--accent-lime)' }}>
                      {sug.label}
                    </span>
                    <span className="truncate text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                      {sug.detail}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'diagram' && (
        <div className="flex-1 flex flex-col min-h-0">
          {diagramError && (
            <div
              className="px-3 py-1.5 text-[11.5px] font-mono-code border-b"
              style={{
                backgroundColor: 'rgba(224,59,22,0.14)',
                borderColor: 'var(--accent-orange)',
                color: 'var(--accent-orange)',
              }}
            >
              {diagramError}
            </div>
          )}
          <textarea
            value={diagramEditing ? diagramDraft : diagramText}
            onChange={(e) => {
              setDiagramEditing(true);
              setDiagramDraft(e.target.value);
            }}
            spellCheck={false}
            className="flex-1 w-full p-3.5 bg-transparent font-mono-code text-[12.5px] leading-[19px] resize-none outline-none overflow-auto"
            style={{ color: 'var(--text-primary)' }}
            aria-label="diagram.json editor"
          />
          {diagramEditing && (
            <div
              className="px-3 py-2 border-t flex items-center justify-between"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-panel)' }}
            >
              <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                Unsaved JSON edits
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDiagramEditing(false);
                    setDiagramError(null);
                  }}
                  className="px-3 py-1 rounded-full text-[11px] font-medium border hover:bg-[var(--bg-hover)] active:scale-95 transition-all"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={handleApplyDiagram}
                  className="btn-lime px-3.5 py-1 rounded-full text-[11px] font-bold"
                >
                  Apply to Canvas
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'libs' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="p-3 border-b shrink-0" style={{ borderColor: 'var(--border-subtle)' }}>
            <div
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl border"
              style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
            >
              <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
              <input
                type="text"
                value={libSearch}
                onChange={(e) => setLibSearch(e.target.value)}
                placeholder="Search Arduino libraries..."
                aria-label="Search Arduino libraries"
                className="w-full bg-transparent outline-none text-[12px]"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {filteredLibs.map((lib) => {
              const installed = installedLibs.includes(lib.id);
              return (
                <div
                  key={lib.id}
                  className="rounded-xl border p-3 transition-colors hover:border-[var(--border-strong)]"
                  style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[12.5px] font-bold" style={{ color: 'var(--text-primary)' }}>
                          {lib.name}
                        </span>
                        <span className="font-mono-code text-[10px]" style={{ color: 'var(--text-muted)' }}>
                          v{lib.version}
                        </span>
                      </div>
                      <div className="text-[10.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {lib.author} · <code className="font-mono-code">{lib.header}</code>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {installed && (
                        <button
                          type="button"
                          onClick={() => onInsertInclude(lib.header)}
                          className="h-6 px-2.5 rounded-full text-[10.5px] font-mono-code border hover:bg-[var(--bg-hover)] active:scale-95 transition-all"
                          style={{ borderColor: 'var(--border-subtle)', color: 'var(--accent-lime)' }}
                          title={`Insert #include <${lib.header}>`}
                        >
                          #include
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onToggleLib(lib.id)}
                        className={
                          installed
                            ? 'h-6 px-2.5 rounded-full text-[10.5px] font-medium border flex items-center gap-1 hover:border-[var(--accent-orange)] hover:text-[var(--accent-orange)] active:scale-95 transition-all'
                            : 'btn-lime h-6 px-3 rounded-full text-[10.5px] font-bold flex items-center gap-1'
                        }
                        style={
                          installed
                            ? { borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
                            : undefined
                        }
                      >
                        {installed ? (
                          <>
                            <Trash2 className="w-3 h-3" />
                            Remove
                          </>
                        ) : (
                          <>
                            <Plus className="w-3 h-3" />
                            Install
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] mt-1.5 leading-snug" style={{ color: 'var(--text-secondary)' }}>
                    {lib.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Status Footer */}
      <div
        className="h-7 shrink-0 px-3 border-t flex items-center justify-between text-[10.5px] font-mono-code"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-subtle)',
          color: error ? 'var(--accent-orange)' : 'var(--text-muted)',
        }}
      >
        <span className="truncate">
          {error ? `⚠ ${error}` : `ATmega328P · ${lines.length} lines · Ctrl+Space autocomplete`}
        </span>
        <span className="shrink-0 pl-2 hidden sm:inline" style={{ color: 'var(--text-muted)' }}>
          C++ / Arduino
        </span>
      </div>
    </section>
  );
};
