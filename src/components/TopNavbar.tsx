import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  Download,
  FileCode2,
  Moon,
  Save,
  Share2,
  Sun,
  Zap,
} from 'lucide-react';
import { StarterTemplate, ThemeMode } from '../types/simulator';

interface TopNavbarProps {
  templates: StarterTemplate[];
  activeTemplateId: string;
  onSelectTemplate: (tpl: StarterTemplate) => void;
  onSaveLocal: () => void;
  onExportIno: () => void;
  onExportDiagram: () => void;
  onShare: () => void;
  onOpenDocs: () => void;
  onOpenDeveloper: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  unsaved: boolean;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  templates,
  activeTemplateId,
  onSelectTemplate,
  onSaveLocal,
  onExportIno,
  onExportDiagram,
  onShare,
  onOpenDocs,
  onOpenDeveloper,
  theme,
  onToggleTheme,
  unsaved,
}) => {
  const [tplOpen, setTplOpen] = useState(false);
  const [saveMenuOpen, setSaveMenuOpen] = useState(false);
  const tplRef = useRef<HTMLDivElement>(null);
  const saveRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (tplRef.current && !tplRef.current.contains(e.target as Node)) setTplOpen(false);
      if (saveRef.current && !saveRef.current.contains(e.target as Node)) setSaveMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const activeTpl = templates.find((t) => t.id === activeTemplateId);

  return (
    <header
      className="h-12 shrink-0 px-3.5 flex items-center justify-between gap-2 select-none z-40 border-b"
      style={{
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-subtle)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Left: VoltUno Wordmark + Templates + Primary Save/Share */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex items-center gap-2 pr-2.5 border-r" style={{ borderColor: 'var(--border-subtle)' }}>
          <div
            className="w-6 h-6 rounded-md flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--accent-lime)', color: 'var(--accent-lime-ink)' }}
          >
            <Zap className="w-4 h-4 fill-current" strokeWidth={2.2} />
          </div>
          <span className="font-extrabold tracking-tight text-[16px] leading-none">
            Volt<span style={{ color: 'var(--accent-lime)' }}>Uno</span>
          </span>
        </div>

        {/* Starter Templates Dropdown */}
        <div className="relative" ref={tplRef}>
          <button
            type="button"
            onClick={() => setTplOpen((v) => !v)}
            className="btn-ghost-tactile h-8 px-2.5 rounded-lg flex items-center gap-1.5 text-[12px] font-medium border whitespace-nowrap hover:bg-[var(--bg-hover)]"
            style={{
              backgroundColor: 'var(--bg-editor)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <FileCode2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-lime)' }} />
            <span className="hidden sm:inline">{activeTpl ? activeTpl.name : 'Templates'}</span>
            <ChevronDown className={`w-3.5 h-3.5 opacity-70 transition-transform ${tplOpen ? 'rotate-180' : ''}`} />
          </button>

          {tplOpen && (
            <div
              className="animate-fade-slide-in absolute left-0 top-10 w-80 rounded-xl border overflow-hidden z-50"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                boxShadow: 'var(--shadow-float)',
              }}
            >
              <div
                className="px-3.5 py-2 text-[10.5px] font-mono-code font-semibold uppercase tracking-wider border-b"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
              >
                Starter Templates
              </div>
              <div className="py-1 max-h-80 overflow-y-auto">
                {templates.map((tpl) => {
                  const selected = tpl.id === activeTemplateId;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        onSelectTemplate(tpl);
                        setTplOpen(false);
                      }}
                      className="w-full text-left px-3.5 py-2.5 flex flex-col gap-0.5 transition-colors hover:bg-[var(--bg-hover)]"
                      style={{
                        backgroundColor: selected ? 'var(--bg-hover)' : 'transparent',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="text-[12.5px] font-semibold"
                          style={{ color: selected ? 'var(--accent-lime)' : 'var(--text-primary)' }}
                        >
                          {tpl.name}
                        </span>
                        <span
                          className="text-[10px] font-mono-code px-1.5 py-0.5 rounded"
                          style={{
                            backgroundColor:
                              tpl.difficulty === 'Beginner'
                                ? 'rgba(204,255,0,0.14)'
                                : 'rgba(224,59,22,0.16)',
                            color:
                              tpl.difficulty === 'Beginner'
                                ? 'var(--accent-lime)'
                                : 'var(--accent-orange)',
                          }}
                        >
                          {tpl.difficulty}
                        </span>
                      </div>
                      <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        {tpl.tagline}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Grouped Save / Export Dropdown */}
        <div className="relative" ref={saveRef}>
          <div className="flex items-center">
            <button
              type="button"
              onClick={onSaveLocal}
              className="btn-lime h-8 pl-2.5 pr-2 rounded-l-lg flex items-center gap-1.5 text-[11.5px] font-bold tracking-wide"
              title="Save workspace (Ctrl+S)"
            >
              <Save className="w-3.5 h-3.5" strokeWidth={2.4} />
              <span className="hidden md:inline">Save</span>
              {unsaved && (
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: 'var(--accent-orange)' }}
                  title="Unsaved changes"
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => setSaveMenuOpen((v) => !v)}
              aria-label="Export options"
              className="btn-lime h-8 px-1.5 rounded-r-lg border-l border-[#050505]/25 flex items-center"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>

          {saveMenuOpen && (
            <div
              className="animate-fade-slide-in absolute left-0 top-10 w-52 rounded-xl border py-1 z-50"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                boxShadow: 'var(--shadow-float)',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  onSaveLocal();
                  setSaveMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-[12px] flex items-center gap-2 hover:bg-[var(--bg-hover)]"
              >
                <Save className="w-3.5 h-3.5" style={{ color: 'var(--accent-lime)' }} />
                Save to Browser
              </button>
              <button
                type="button"
                onClick={() => {
                  onExportIno();
                  setSaveMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-[12px] flex items-center gap-2 hover:bg-[var(--bg-hover)]"
              >
                <Download className="w-3.5 h-3.5" />
                Export sketch.ino
              </button>
              <button
                type="button"
                onClick={() => {
                  onExportDiagram();
                  setSaveMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-[12px] flex items-center gap-2 hover:bg-[var(--bg-hover)]"
              >
                <Download className="w-3.5 h-3.5" />
                Export diagram.json
              </button>
              <div className="my-1 border-t" style={{ borderColor: 'var(--border-subtle)' }} />
              <button
                type="button"
                onClick={() => {
                  onShare();
                  setSaveMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-[12px] flex items-center gap-2 hover:bg-[var(--bg-hover)]"
              >
                <Share2 className="w-3.5 h-3.5" style={{ color: 'var(--accent-lime)' }} />
                Copy Share Link
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Right: Clickable Creator Pill, Docs, Theme Toggle */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenDeveloper}
          className="btn-ghost-tactile hidden sm:flex items-center gap-2 h-8 px-3 rounded-full border text-[11.5px] font-medium whitespace-nowrap hover:border-[var(--accent-lime)] hover:bg-[var(--bg-hover)]"
          style={{
            backgroundColor: 'var(--bg-editor)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
          title="About the Developer — Midaso Edasa Busho"
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--accent-lime)' }} />
          <span>Built by Midaso Edasa</span>
        </button>

        <button
          type="button"
          onClick={onOpenDocs}
          className="btn-ghost-tactile h-8 px-2.5 rounded-lg flex items-center gap-1.5 text-[12px] font-medium border hover:bg-[var(--bg-hover)]"
          style={{
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
          title="Arduino Uno Pinout Guide & API Reference"
        >
          <BookOpen className="w-3.5 h-3.5" style={{ color: 'var(--accent-lime)' }} />
          <span className="hidden md:inline">Docs</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          className="btn-ghost-tactile h-8 w-8 rounded-lg flex items-center justify-center border hover:bg-[var(--bg-hover)]"
          style={{
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>
      </div>
    </header>
  );
};
