import React, { useEffect, useMemo, useRef, useState } from 'react';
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

const FONT_SIZE_KEY = 'voltuno_editor_fontsize_v1';
const DEFAULT_FONT_SIZE = 14.5;
const MIN_FONT_SIZE = 11.5;
const MAX_FONT_SIZE = 22.5;
const EDITOR_PAD = 16;

const AUTO_CLOSE_PAIRS: Record<string, string> = {
  '(': ')',
  '{': '}',
  '[': ']',
  '"': '"',
  "'": "'",
};

const CLOSING_CHARS = new Set(Object.values(AUTO_CLOSE_PAIRS));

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

function getLineNumberFromCaret(text: string, caret: number): number {
  let line = 1;
  const limit = Math.min(caret, text.length);
  for (let i = 0; i < limit; i++) {
    if (text.charCodeAt(i) === 10) line++;
  }
  return line;
}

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
  const [activeLine, setActiveLine] = useState<number>(1);
  const [editorFocused, setEditorFocused] = useState(false);
  const [fontSize, setFontSize] = useState<number>(() => {
    try {
      const raw = Number(window.localStorage.getItem(FONT_SIZE_KEY));
      if (Number.isFinite(raw) && raw >= MIN_FONT_SIZE && raw <= MAX_FONT_SIZE) {
        return raw;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_FONT_SIZE;
  });

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  const lineHeightPx = Math.round(fontSize * 1.65);

  useEffect(() => {
    try {
      window.localStorage.setItem(FONT_SIZE_KEY, String(fontSize));
    } catch {
      // noop
    }
  }, [fontSize]);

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

  const syncActiveLine = (ta: HTMLTextAreaElement | null) => {
    if (!ta) return;
    setActiveLine(getLineNumberFromCaret(ta.value, ta.selectionStart));
  };

  const setSelectionAfterRender = (start: number, end: number = start) => {
    window.requestAnimationFrame(() => {
      const ta = textareaRef.current;
      if (!ta) return;
      ta.focus();
      ta.setSelectionRange(start, end);
      syncActiveLine(ta);
      syncScroll();
    });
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
    setSelectionAfterRender(replaced.length);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const ta = e.currentTarget;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;

    // 1. Autocomplete navigation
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

    // 2. Manual autocomplete trigger
    if ((e.ctrlKey || e.metaKey) && e.code === 'Space') {
      e.preventDefault();
      updateAutocomplete(code, start);
      return;
    }

    // 3. Tab key inserts 2 spaces (or indents selection)
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      const next = `${code.slice(0, start)}  ${code.slice(end)}`;
      onCodeChange(next);
      setSelectionAfterRender(start + 2);
      return;
    }

    // 4. Smart Enter indentation (and auto-expand inside {})
    if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const lineStart = code.lastIndexOf('\n', start - 1) + 1;
      const currentLine = code.slice(lineStart, start);
      const baseIndent = currentLine.match(/^[ \t]*/)?.[0] || '';
      const prevChar = code[start - 1];
      const nextChar = code[end];

      if (prevChar === '{' && nextChar === '}') {
        e.preventDefault();
        const insert = `\n${baseIndent}  \n${baseIndent}`;
        onCodeChange(`${code.slice(0, start)}${insert}${code.slice(end)}`);
        setSelectionAfterRender(start + 1 + baseIndent.length + 2);
        return;
      }

      if (prevChar === '{') {
        e.preventDefault();
        const insert = `\n${baseIndent}  `;
        onCodeChange(`${code.slice(0, start)}${insert}${code.slice(end)}`);
        setSelectionAfterRender(start + insert.length);
        return;
      }

      if (baseIndent.length > 0) {
        e.preventDefault();
        const insert = `\n${baseIndent}`;
        onCodeChange(`${code.slice(0, start)}${insert}${code.slice(end)}`);
        setSelectionAfterRender(start + insert.length);
        return;
      }
    }

    // 5. Backspace removes empty matching pair
    if (e.key === 'Backspace' && start === end && start > 0) {
      const prevChar = code[start - 1];
      const nextChar = code[start];
      if (AUTO_CLOSE_PAIRS[prevChar] && AUTO_CLOSE_PAIRS[prevChar] === nextChar) {
        e.preventDefault();
        onCodeChange(`${code.slice(0, start - 1)}${code.slice(start + 1)}`);
        setSelectionAfterRender(start - 1);
        return;
      }
    }

    // 6. Auto-closing brackets / quotes & skip-over
    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      const nextChar = code[end];
      if (start === end && CLOSING_CHARS.has(e.key) && nextChar === e.key) {
        e.preventDefault();
        setSelectionAfterRender(start + 1);
        return;
      }
      const closeChar = AUTO_CLOSE_PAIRS[e.key];
      if (closeChar) {
        e.preventDefault();
        if (start !== end) {
          const selected = code.slice(start, end);
          onCodeChange(`${code.slice(0, start)}${e.key}${selected}${closeChar}${code.slice(end)}`);
          setSelectionAfterRender(start + 1, end + 1);
        } else {
          onCodeChange(`${code.slice(0, start)}${e.key}${closeChar}${code.slice(end)}`);
          setSelectionAfterRender(start + 1);
        }
      }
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

  const adjustFontSize = (delta: number) => {
    setFontSize((prev) => {
      const next = Math.max(MIN_FONT_SIZE, Math.min(MAX_FONT_SIZE, Number((prev + delta).toFixed(1))));
      return next;
    });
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
        className="h-11 shrink-0 flex items-center justify-between gap-1 border-b pr-2 overflow-x-auto"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {/* File Tabs */}
        <div className="flex items-center h-full shrink-0">
          {[
            { id: 'sketch' as const, label: 'sketch.ino', icon: Sparkles },
            { id: 'diagram' as const, label: 'diagram.json', icon: FileJson },
            { id: 'libs' as const, label: 'Libraries', icon: Package },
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
                className="h-full px-3.5 flex items-center gap-2 text-[13px] font-medium whitespace-nowrap border-b-2 transition-colors"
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

        {/* Font Size (A- / A+) + Format & Copy Actions */}
        {activeTab !== 'libs' && (
          <div className="flex items-center gap-1.5 shrink-0 pl-2">
            <div
              className="flex items-center rounded-lg border overflow-hidden"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-editor)',
              }}
              title={`Editor font size: ${fontSize}px`}
            >
              <button
                type="button"
                onClick={() => adjustFontSize(-1)}
                disabled={fontSize <= MIN_FONT_SIZE}
                className="btn-ghost-tactile h-7 px-2 flex items-center justify-center text-[11.5px] font-semibold hover:bg-[var(--bg-hover)] disabled:opacity-35"
                style={{ color: 'var(--text-secondary)' }}
                aria-label="Decrease code font size"
                title="Decrease font size (A-)"
              >
                A-
              </button>
              <span
                className="text-[11px] font-mono-code px-1 tabular-nums select-none hidden xl:inline"
                style={{ color: 'var(--text-muted)' }}
              >
                {fontSize}
              </span>
              <button
                type="button"
                onClick={() => adjustFontSize(1)}
                disabled={fontSize >= MAX_FONT_SIZE}
                className="btn-ghost-tactile h-7 px-2 flex items-center justify-center text-[11.5px] font-semibold border-l hover:bg-[var(--bg-hover)] disabled:opacity-35"
                style={{
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
                aria-label="Increase code font size"
                title="Increase font size (A+)"
              >
                A+
              </button>
            </div>

            <button
              type="button"
              onClick={handleFormat}
              className="btn-ghost-tactile h-7 px-2.5 rounded-lg flex items-center gap-1.5 text-[12px] font-medium border hover:bg-[var(--bg-hover)] active:scale-95"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
              title="Format code"
              aria-label="Format code"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Format</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="btn-ghost-tactile h-7 px-2.5 rounded-lg flex items-center gap-1.5 text-[12px] font-medium border hover:bg-[var(--bg-hover)] active:scale-95"
              style={{
                borderColor: 'var(--border-subtle)',
                color: copied ? 'var(--accent-lime)' : 'var(--text-secondary)',
              }}
              title="Copy code"
              aria-label="Copy code"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden lg:inline">{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Tab Body */}
      {activeTab === 'sketch' && (
        <div className="relative flex-1 flex min-h-0 overflow-hidden">
          {/* Separated Line Numbers Gutter */}
          <div
            ref={gutterRef}
            className="w-12 shrink-0 text-right font-mono-code select-none overflow-hidden border-r"
            style={{
              backgroundColor: 'var(--bg-panel)',
              borderColor: 'var(--border-subtle)',
              fontSize: `${fontSize}px`,
              lineHeight: `${lineHeightPx}px`,
              paddingTop: `${EDITOR_PAD}px`,
              paddingBottom: `${EDITOR_PAD}px`,
            }}
          >
            {lines.map((_, i) => {
              const lineNum = i + 1;
              const isErr = errorLine === lineNum;
              const isActive = editorFocused && activeLine === lineNum && !isErr;
              return (
                <div
                  key={i}
                  className="pr-3 tabular-nums"
                  style={{
                    height: `${lineHeightPx}px`,
                    lineHeight: `${lineHeightPx}px`,
                    color: isErr
                      ? '#FFFCFC'
                      : isActive
                        ? 'var(--text-primary)'
                        : 'var(--code-gutter)',
                    fontWeight: isErr || isActive ? 600 : 400,
                    backgroundColor: isErr
                      ? '#E03B16'
                      : isActive
                        ? 'var(--code-active-line)'
                        : undefined,
                    fontSize: `${Math.max(11, fontSize - 1.5)}px`,
                  }}
                >
                  {lineNum}
                </div>
              );
            })}
          </div>

          {/* Highlighted pre + transparent textarea */}
          <div className="relative flex-1 min-w-0 overflow-hidden">
            <pre
              ref={highlightRef}
              aria-hidden="true"
              className="code-editor-layer m-0 absolute inset-0 overflow-hidden pointer-events-none"
              style={{
                fontSize: `${fontSize}px`,
                lineHeight: `${lineHeightPx}px`,
                padding: `${EDITOR_PAD}px`,
              }}
            >
              {highlightedLines.map((tokens, lineIdx) => {
                const lineNum = lineIdx + 1;
                const isErr = errorLine === lineNum;
                const isActive = editorFocused && activeLine === lineNum && !isErr;
                return (
                  <div
                    key={lineIdx}
                    className="relative"
                    style={{
                      minHeight: `${lineHeightPx}px`,
                      height: `${lineHeightPx}px`,
                      lineHeight: `${lineHeightPx}px`,
                      marginLeft: `-${EDITOR_PAD}px`,
                      marginRight: `-${EDITOR_PAD}px`,
                      paddingLeft: `${EDITOR_PAD}px`,
                      paddingRight: `${EDITOR_PAD}px`,
                      backgroundColor: isErr
                        ? 'rgba(224, 59, 22, 0.22)'
                        : isActive
                          ? 'var(--code-active-line)'
                          : undefined,
                      boxShadow: isErr ? 'inset 3px 0 0 #E03B16' : undefined,
                    }}
                  >
                    {tokens.length === 0 ? (
                      ' '
                    ) : (
                      tokens.map((tok, ti) => (
                        <span
                          key={ti}
                          style={{
                            color: TOKEN_COLOR[tok.kind],
                            fontStyle: tok.kind === 'comment' ? 'italic' : undefined,
                          }}
                        >
                          {tok.text}
                        </span>
                      ))
                    )}
                  </div>
                );
              })}
            </pre>

            <textarea
              ref={textareaRef}
              value={code}
              onChange={(e) => {
                onCodeChange(e.target.value);
                syncActiveLine(e.target);
                updateAutocomplete(e.target.value, e.target.selectionStart);
              }}
              onClick={(e) => syncActiveLine(e.currentTarget)}
              onKeyUp={(e) => syncActiveLine(e.currentTarget)}
              onSelect={(e) => syncActiveLine(e.currentTarget)}
              onFocus={(e) => {
                setEditorFocused(true);
                syncActiveLine(e.currentTarget);
              }}
              onScroll={syncScroll}
              onKeyDown={handleKeyDown}
              onBlur={() => {
                setEditorFocused(false);
                window.setTimeout(() => setSuggestions([]), 120);
              }}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              autoComplete="off"
              wrap="off"
              className="code-editor-layer code-editor-textarea m-0 absolute inset-0 w-full h-full resize-none outline-none overflow-auto"
              style={{
                fontSize: `${fontSize}px`,
                lineHeight: `${lineHeightPx}px`,
                padding: `${EDITOR_PAD}px`,
              }}
              aria-label="Arduino sketch.ino editor"
            />

            {/* Autocomplete popup */}
            {suggestions.length > 0 && (
              <div
                className="animate-fade-slide-in absolute left-4 bottom-3 w-80 max-w-[calc(100%-2rem)] rounded-2xl border p-1.5 z-20"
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
                    className="w-full px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 text-[13px] transition-colors"
                    style={{
                      backgroundColor: i === selectedSug ? 'var(--bg-hover)' : 'transparent',
                    }}
                  >
                    <span className="font-mono-code font-semibold" style={{ color: 'var(--accent-lime)' }}>
                      {sug.label}
                    </span>
                    <span className="truncate text-[12px]" style={{ color: 'var(--text-muted)' }}>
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
              className="px-4 py-2 text-[12.5px] font-mono-code border-b"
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
            className="flex-1 w-full p-4 bg-transparent font-mono-code resize-none outline-none overflow-auto"
            style={{
              color: 'var(--text-primary)',
              fontSize: `${fontSize}px`,
              lineHeight: `${lineHeightPx}px`,
              tabSize: 2,
            }}
            aria-label="diagram.json editor"
          />
          {diagramEditing && (
            <div
              className="px-4 py-2.5 border-t flex items-center justify-between"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-panel)' }}
            >
              <span className="text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
                Unsaved JSON edits
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDiagramEditing(false);
                    setDiagramError(null);
                  }}
                  className="px-3.5 py-1.5 rounded-full text-[12.5px] font-medium border hover:bg-[var(--bg-hover)] active:scale-95 transition-all"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={handleApplyDiagram}
                  className="btn-lime px-4 py-1.5 rounded-full text-[12.5px] font-bold"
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
          <div className="p-3.5 border-b shrink-0" style={{ borderColor: 'var(--border-subtle)' }}>
            <div
              className="flex items-center gap-2 px-3 py-2 rounded-xl border"
              style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
            >
              <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
              <input
                type="text"
                value={libSearch}
                onChange={(e) => setLibSearch(e.target.value)}
                placeholder="Search Arduino libraries..."
                aria-label="Search Arduino libraries"
                className="w-full bg-transparent outline-none text-[16px] md:text-[13.5px]"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
            {filteredLibs.map((lib) => {
              const installed = installedLibs.includes(lib.id);
              return (
                <div
                  key={lib.id}
                  className="rounded-xl border p-3.5 transition-colors hover:border-[var(--border-strong)]"
                  style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[13.5px] font-bold" style={{ color: 'var(--text-primary)' }}>
                          {lib.name}
                        </span>
                        <span className="font-mono-code text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          v{lib.version}
                        </span>
                      </div>
                      <div className="text-[12px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {lib.author} · <code className="font-mono-code">{lib.header}</code>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {installed && (
                        <button
                          type="button"
                          onClick={() => onInsertInclude(lib.header)}
                          className="h-7 px-3 rounded-full text-[11.5px] font-mono-code border hover:bg-[var(--bg-hover)] active:scale-95 transition-all"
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
                            ? 'h-7 px-3 rounded-full text-[11.5px] font-medium border flex items-center gap-1 hover:border-[var(--accent-orange)] hover:text-[var(--accent-orange)] active:scale-95 transition-all'
                            : 'btn-lime h-7 px-3.5 rounded-full text-[11.5px] font-bold flex items-center gap-1'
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
                  <p className="text-[12.5px] mt-2 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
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
        className="h-8 shrink-0 px-3.5 border-t flex items-center justify-between text-[12px] font-mono-code"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-subtle)',
          color: error ? 'var(--accent-orange)' : 'var(--text-muted)',
        }}
      >
        <span className="truncate">
          {error ? `⚠ ${error}` : `ATmega328P · Ln ${activeLine} · ${lines.length} lines · Ctrl+Space`}
        </span>
        <span className="shrink-0 pl-2 hidden sm:inline" style={{ color: 'var(--text-muted)' }}>
          {fontSize}px · C++
        </span>
      </div>
    </section>
  );
};
