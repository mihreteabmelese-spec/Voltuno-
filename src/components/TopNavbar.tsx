import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  Download,
  FileCode2,
  Menu,
  Moon,
  Play,
  Save,
  Search,
  Share2,
  Square,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import { StarterTemplate, ThemeMode } from '../types/simulator';

type TemplateFilter = 'All' | StarterTemplate['difficulty'];

const TEMPLATE_FILTER_TABS: TemplateFilter[] = ['All', 'Beginner', 'Intermediate', 'Sensors'];

const DIFFICULTY_META: Record<
  StarterTemplate['difficulty'],
  { heading: string; color: string }
> = {
  Beginner: { heading: 'Beginner — LEDs & Inputs', color: 'var(--accent-lime)' },
  Intermediate: { heading: 'Intermediate — Sound, Motion & Displays', color: 'var(--code-keyword)' },
  Sensors: { heading: 'Sensors & Smart Systems', color: 'var(--accent-orange)' },
};

interface TopNavbarProps {
  templates: StarterTemplate[];
  activeTemplateId: string;
  onSelectTemplate: (tpl: StarterTemplate) => void;
  onSaveLocal: () => void;
  onExportIno: () => void;
  onExportDiagram: () => void;
  onShare: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  unsaved: boolean;
  running: boolean;
  onPlay: () => void;
  onStop: () => void;
  onOpenLanding: () => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  templates,
  activeTemplateId,
  onSelectTemplate,
  onSaveLocal,
  onExportIno,
  onExportDiagram,
  onShare,
  theme,
  onToggleTheme,
  unsaved,
  running,
  onPlay,
  onStop,
  onOpenLanding,
}) => {
  const [tplOpen, setTplOpen] = useState(false);
  const [tplFilter, setTplFilter] = useState<TemplateFilter>('All');
  const [tplQuery, setTplQuery] = useState('');
  const [saveMenuOpen, setSaveMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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

  useEffect(() => {
    if (!mobileMenuOpen && !tplOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setTplOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen, tplOpen]);

  const activeTpl = templates.find((t) => t.id === activeTemplateId);

  const normalizedQuery = tplQuery.trim().toLowerCase();
  const filteredTemplates = templates.filter((tpl) => {
    if (tplFilter !== 'All' && tpl.difficulty !== tplFilter) return false;
    if (!normalizedQuery) return true;
    return (
      tpl.name.toLowerCase().includes(normalizedQuery) ||
      tpl.tagline.toLowerCase().includes(normalizedQuery) ||
      tpl.difficulty.toLowerCase().includes(normalizedQuery)
    );
  });

  const groupedTemplates: Array<{
    difficulty: StarterTemplate['difficulty'];
    heading: string;
    items: StarterTemplate[];
  }> = (['Beginner', 'Intermediate', 'Sensors'] as const)
    .map((diff) => ({
      difficulty: diff,
      heading: DIFFICULTY_META[diff].heading,
      items: filteredTemplates.filter((t) => t.difficulty === diff),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <>
      <header
        className="h-13 shrink-0 px-3.5 md:px-4 flex items-center justify-between gap-2.5 select-none z-40 border-b"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
      >
        {/* Left: VoltUno Wordmark (+ Desktop Story, Templates & Save) */}
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="flex items-center gap-2 md:pr-3 md:border-r shrink-0"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <button
              type="button"
              onClick={onOpenLanding}
              title="Back to VoltUno Story"
              className="flex items-center gap-2 rounded-lg py-1 pr-1 transition-opacity hover:opacity-85 focus:outline-none"
            >
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--accent-lime)', color: 'var(--accent-lime-ink)' }}
              >
                <Zap className="w-4 h-4 fill-current" strokeWidth={2.2} />
              </div>
              <span className="font-bold tracking-tight text-[19px] leading-none">
                Volt<span style={{ color: 'var(--accent-lime)' }}>Uno</span>
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenLanding}
              className="hidden md:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[13px] font-medium whitespace-nowrap transition-colors hover:bg-[var(--bg-hover)]"
              style={{ color: 'var(--text-secondary)' }}
              title="Read Why I Built VoltUno & Builder Story"
            >
              <BookOpen className="w-3.5 h-3.5" style={{ color: 'var(--accent-lime)' }} />
              <span>Story</span>
            </button>
          </div>

          {/* Desktop-only Starter Templates Dropdown */}
          <div className="relative hidden md:block" ref={tplRef}>
            <button
              type="button"
              onClick={() => setTplOpen((v) => !v)}
              className="btn-ghost-tactile h-9 px-3.5 rounded-xl flex items-center gap-2 text-[13.5px] font-medium border whitespace-nowrap hover:bg-[var(--bg-hover)]"
              style={{
                backgroundColor: 'var(--bg-editor)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <FileCode2 className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-lime)' }} />
              <span>{activeTpl ? activeTpl.name : 'Templates'}</span>
              <ChevronDown className={`w-3.5 h-3.5 opacity-70 transition-transform ${tplOpen ? 'rotate-180' : ''}`} />
            </button>

            {tplOpen && (
              <div
                className="animate-fade-slide-in absolute left-0 top-11 w-[420px] max-w-[92vw] rounded-2xl border overflow-hidden z-50 flex flex-col"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  boxShadow: 'var(--shadow-float)',
                }}
              >
                {/* Header + Search + Category Filter Tabs */}
                <div
                  className="p-3 space-y-2.5 border-b"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-panel)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[11px] font-mono-code font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Starter Templates
                    </span>
                    <span
                      className="text-[11px] font-mono-code tabular-nums"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {filteredTemplates.length} of {templates.length}
                    </span>
                  </div>

                  {/* Search Bar */}
                  <div className="relative">
                    <Search
                      className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      style={{ color: 'var(--text-muted)' }}
                    />
                    <input
                      type="text"
                      value={tplQuery}
                      onChange={(e) => setTplQuery(e.target.value)}
                      placeholder="Search LED, servo, LCD, ultrasonic..."
                      className="w-full h-9 pl-8 pr-8 rounded-xl border text-[13px] outline-none focus:border-[var(--accent-lime)]"
                      style={{
                        backgroundColor: 'var(--bg-editor)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                    {tplQuery && (
                      <button
                        type="button"
                        onClick={() => setTplQuery('')}
                        aria-label="Clear template search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {/* Segmented Category Filter Tabs */}
                  <div
                    className="grid grid-cols-4 gap-1 p-1 rounded-xl border"
                    style={{
                      backgroundColor: 'var(--bg-editor)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    {TEMPLATE_FILTER_TABS.map((tab) => {
                      const active = tplFilter === tab;
                      return (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setTplFilter(tab)}
                          className="h-7 px-2 rounded-lg text-[12px] font-semibold whitespace-nowrap transition-colors"
                          style={{
                            backgroundColor: active ? 'var(--accent-lime)' : 'transparent',
                            color: active ? 'var(--accent-lime-ink)' : 'var(--text-secondary)',
                          }}
                        >
                          {tab}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Template List Grouped by Difficulty */}
                <div className="max-h-[420px] overflow-y-auto divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                  {groupedTemplates.length === 0 ? (
                    <div className="p-6 text-center space-y-2.5">
                      <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
                        No starter templates match &ldquo;{tplQuery}&rdquo;.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setTplQuery('');
                          setTplFilter('All');
                        }}
                        className="h-8 px-3.5 rounded-lg border text-[12px] font-semibold hover:bg-[var(--bg-hover)]"
                        style={{
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--accent-lime)',
                        }}
                      >
                        Reset filters
                      </button>
                    </div>
                  ) : (
                    groupedTemplates.map((group) => (
                      <div key={group.difficulty} className="py-1.5" style={{ borderColor: 'var(--border-subtle)' }}>
                        <div
                          className="px-3.5 py-1.5 text-[11px] font-mono-code font-semibold tracking-wide"
                          style={{ color: DIFFICULTY_META[group.difficulty].color }}
                        >
                          {group.heading}
                        </div>
                        {group.items.map((tpl) => {
                          const selected = tpl.id === activeTemplateId;
                          return (
                            <button
                              key={tpl.id}
                              type="button"
                              onClick={() => {
                                onSelectTemplate(tpl);
                                setTplOpen(false);
                              }}
                              className="w-full text-left px-3.5 py-2 flex flex-col gap-0.5 transition-colors hover:bg-[var(--bg-hover)]"
                              style={{
                                backgroundColor: selected ? 'var(--bg-hover)' : 'transparent',
                              }}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className="text-[13px] font-semibold truncate"
                                  style={{ color: selected ? 'var(--accent-lime)' : 'var(--text-primary)' }}
                                >
                                  {tpl.name}
                                </span>
                                <span
                                  className="text-[11px] font-mono-code shrink-0"
                                  style={{ color: DIFFICULTY_META[tpl.difficulty].color }}
                                >
                                  {selected ? 'Active' : tpl.difficulty}
                                </span>
                              </div>
                              <span className="text-[11.5px] line-clamp-1" style={{ color: 'var(--text-secondary)' }}>
                                {tpl.tagline}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Desktop-only Grouped Save / Export Dropdown */}
          <div className="relative hidden md:block" ref={saveRef}>
            <div className="flex items-center">
              <button
                type="button"
                onClick={onSaveLocal}
                className="btn-lime h-9 pl-3.5 pr-3 rounded-l-full flex items-center gap-1.5 text-[13px] font-bold tracking-tight"
                title="Save workspace (Ctrl+S)"
              >
                <Save className="w-3.5 h-3.5" strokeWidth={2.4} />
                <span>Save</span>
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
                className="btn-lime h-9 pl-1.5 pr-2.5 rounded-r-full border-l border-[#050505]/25 flex items-center"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>

            {saveMenuOpen && (
              <div
                className="animate-fade-slide-in absolute left-0 top-11 w-56 rounded-2xl border py-1.5 z-50"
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
                  className="w-full text-left px-3.5 py-2 text-[13px] flex items-center gap-2.5 hover:bg-[var(--bg-hover)]"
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
                  className="w-full text-left px-3.5 py-2 text-[13px] flex items-center gap-2.5 hover:bg-[var(--bg-hover)]"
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
                  className="w-full text-left px-3.5 py-2 text-[13px] flex items-center gap-2.5 hover:bg-[var(--bg-hover)]"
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
                  className="w-full text-left px-3.5 py-2 text-[13px] flex items-center gap-2.5 hover:bg-[var(--bg-hover)]"
                >
                  <Share2 className="w-3.5 h-3.5" style={{ color: 'var(--accent-lime)' }} />
                  Copy Share Link
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Desktop Static Creator Badge & Theme Toggle */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <div
            className="flex items-center gap-2 h-9 px-3.5 rounded-full border text-[13px] font-medium whitespace-nowrap"
            style={{
              backgroundColor: 'var(--bg-editor)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--accent-lime)' }} />
            <span>Built by Midaso Edasa Busho</span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="btn-ghost-tactile h-9 w-9 rounded-full flex items-center justify-center border hover:bg-[var(--bg-hover)]"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* Right: Mobile-only Always-Accessible Play/Stop Pill + Menu Button */}
        <div className="flex md:hidden items-center gap-2 shrink-0">
          {!running ? (
            <button
              type="button"
              onClick={onPlay}
              className="btn-lime h-10 pl-3.5 pr-4 rounded-full flex items-center gap-1.5 text-[13px] font-bold tracking-wide"
              aria-label="Start Simulation"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Play
            </button>
          ) : (
            <button
              type="button"
              onClick={onStop}
              className="btn-orange h-10 pl-3.5 pr-4 rounded-full flex items-center gap-1.5 text-[13px] font-bold tracking-wide"
              aria-label="Stop Simulation"
            >
              <span className="w-2 h-2 rounded-full bg-white animate-pulse-live" />
              <Square className="w-3 h-3 fill-current" />
              Stop
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="btn-ghost-tactile h-10 w-10 rounded-full flex items-center justify-center border"
            style={{
              backgroundColor: 'var(--bg-editor)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Mobile Slide-Over Menu Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside
            className="animate-drawer-in relative w-[86vw] max-w-xs h-full rounded-l-2xl border-l flex flex-col overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-panel)',
              borderColor: 'var(--border-subtle)',
              boxShadow: 'var(--shadow-float)',
            }}
            role="dialog"
            aria-modal="true"
            aria-label="VoltUno menu"
          >
            {/* Drawer Header */}
            <div
              className="px-4 py-3.5 flex items-center justify-between border-b shrink-0"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center gap-2">
                <div
                  className="w-6 h-6 rounded-lg flex items-center justify-center"
                  style={{ backgroundColor: 'var(--accent-lime)', color: 'var(--accent-lime-ink)' }}
                >
                  <Zap className="w-3.5 h-3.5 fill-current" strokeWidth={2.2} />
                </div>
                <span className="font-bold text-[16px]">
                  Volt<span style={{ color: 'var(--accent-lime)' }}>Uno</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="w-9 h-9 rounded-full flex items-center justify-center border"
                style={{
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {/* Return to Story & Builder Page */}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenLanding();
                }}
                className="w-full h-11 px-3.5 rounded-xl border flex items-center justify-between text-[13.5px] font-semibold"
                style={{
                  backgroundColor: 'var(--bg-editor)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <span className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4" style={{ color: 'var(--accent-lime)' }} />
                  VoltUno Story &amp; Builder
                </span>
                <span className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                  Home →
                </span>
              </button>

              {/* Save & Share Quick Actions */}
              <div className="space-y-2">
                <p
                  className="text-[11px] font-mono-code font-semibold uppercase tracking-wider px-1"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Workspace
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSaveLocal();
                      setMobileMenuOpen(false);
                    }}
                    className="btn-lime h-11 rounded-xl flex items-center justify-center gap-2 text-[13.5px] font-bold"
                  >
                    <Save className="w-4 h-4" />
                    Save
                    {unsaved && (
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: 'var(--accent-orange)' }}
                      />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onShare();
                      setMobileMenuOpen(false);
                    }}
                    className="btn-ghost-tactile h-11 rounded-xl border flex items-center justify-center gap-2 text-[13.5px] font-semibold"
                    style={{
                      backgroundColor: 'var(--bg-editor)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Share2 className="w-4 h-4" style={{ color: 'var(--accent-lime)' }} />
                    Share
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onExportIno();
                      setMobileMenuOpen(false);
                    }}
                    className="h-10 rounded-xl border flex items-center justify-center gap-1.5 text-[12.5px] font-medium"
                    style={{
                      backgroundColor: 'var(--bg-editor)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <Download className="w-3.5 h-3.5" />
                    sketch.ino
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onExportDiagram();
                      setMobileMenuOpen(false);
                    }}
                    className="h-10 rounded-xl border flex items-center justify-center gap-1.5 text-[12.5px] font-medium"
                    style={{
                      backgroundColor: 'var(--bg-editor)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <Download className="w-3.5 h-3.5" />
                    diagram.json
                  </button>
                </div>
              </div>

              {/* Theme Toggle */}
              <div className="space-y-2">
                <p
                  className="text-[11px] font-mono-code font-semibold uppercase tracking-wider px-1"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Appearance
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onToggleTheme();
                  }}
                  className="w-full h-11 px-3.5 rounded-xl border flex items-center justify-between text-[13.5px] font-medium"
                  style={{
                    backgroundColor: 'var(--bg-editor)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
                  <span
                    className="w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: 'var(--bg-panel)', color: 'var(--accent-lime)' }}
                  >
                    {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  </span>
                </button>
              </div>

              {/* Starter Templates */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <p
                    className="text-[11px] font-mono-code font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Starter Templates
                  </p>
                  <span
                    className="text-[11px] font-mono-code tabular-nums"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {filteredTemplates.length}/{templates.length}
                  </span>
                </div>

                {/* Mobile Search */}
                <div className="relative">
                  <Search
                    className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <input
                    type="text"
                    value={tplQuery}
                    onChange={(e) => setTplQuery(e.target.value)}
                    placeholder="Search templates..."
                    className="w-full h-10 pl-9 pr-8 rounded-xl border text-[16px] md:text-[13px] outline-none focus:border-[var(--accent-lime)]"
                    style={{
                      backgroundColor: 'var(--bg-editor)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  {tplQuery && (
                    <button
                      type="button"
                      onClick={() => setTplQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Mobile Category Filter Tabs */}
                <div
                  className="grid grid-cols-4 gap-1 p-1 rounded-xl border"
                  style={{
                    backgroundColor: 'var(--bg-editor)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  {TEMPLATE_FILTER_TABS.map((tab) => {
                    const active = tplFilter === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setTplFilter(tab)}
                        className="h-8 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors"
                        style={{
                          backgroundColor: active ? 'var(--accent-lime)' : 'transparent',
                          color: active ? 'var(--accent-lime-ink)' : 'var(--text-secondary)',
                        }}
                      >
                        {tab}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-3">
                  {groupedTemplates.length === 0 ? (
                    <div
                      className="p-4 rounded-xl border text-center space-y-2"
                      style={{
                        backgroundColor: 'var(--bg-editor)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <p className="text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
                        No templates match &ldquo;{tplQuery}&rdquo;.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setTplQuery('');
                          setTplFilter('All');
                        }}
                        className="h-8 px-3 rounded-lg border text-[12px] font-semibold"
                        style={{
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--accent-lime)',
                        }}
                      >
                        Show all templates
                      </button>
                    </div>
                  ) : (
                    groupedTemplates.map((group) => (
                      <div key={group.difficulty} className="space-y-1.5">
                        <p
                          className="text-[10.5px] font-mono-code font-semibold px-1"
                          style={{ color: DIFFICULTY_META[group.difficulty].color }}
                        >
                          {group.heading}
                        </p>
                        {group.items.map((tpl) => {
                          const selected = tpl.id === activeTemplateId;
                          return (
                            <button
                              key={tpl.id}
                              type="button"
                              onClick={() => {
                                onSelectTemplate(tpl);
                                setMobileMenuOpen(false);
                              }}
                              className="w-full text-left p-3 rounded-xl border flex flex-col gap-0.5 transition-colors"
                              style={{
                                backgroundColor: selected ? 'var(--bg-hover)' : 'var(--bg-editor)',
                                borderColor: selected ? 'var(--accent-lime)' : 'var(--border-subtle)',
                              }}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className="text-[13px] font-semibold"
                                  style={{ color: selected ? 'var(--accent-lime)' : 'var(--text-primary)' }}
                                >
                                  {tpl.name}
                                </span>
                                <span
                                  className="text-[10.5px] font-mono-code shrink-0"
                                  style={{ color: DIFFICULTY_META[tpl.difficulty].color }}
                                >
                                  {selected ? 'Active' : tpl.difficulty}
                                </span>
                              </div>
                              <span className="text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>
                                {tpl.tagline}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Static Footer Credit */}
            <div
              className="px-4 py-3.5 border-t flex items-center justify-center shrink-0"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-editor)',
                paddingBottom: 'calc(0.875rem + env(safe-area-inset-bottom, 0px))',
              }}
            >
              <div className="flex items-center gap-2 text-[12.5px] font-medium" style={{ color: 'var(--text-primary)' }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--accent-lime)' }} />
                <span>Built by Midaso Edasa Busho</span>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
