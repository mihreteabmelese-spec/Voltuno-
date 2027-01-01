import { useCallback, useEffect, useRef, useState } from 'react';
import { Code2, Cpu, Terminal } from 'lucide-react';
import {
  ComponentType,
  DiagramData,
  PartRuntimeState,
  PlotterSample,
  SerialEntry,
  SimulationSnapshot,
  StarterTemplate,
  ThemeMode,
} from './types/simulator';
import { STARTER_TEMPLATES } from './data/templates';
import { LIBRARY_CATALOG } from './data/libraries';
import { ArduinoSimulationEngine } from './engine/arduinoEngine';
import { buzzerAudio } from './engine/audioEngine';
import { TopNavbar } from './components/TopNavbar';
import { CodeEditorPane } from './components/CodeEditorPane';
import { SimulationCanvas } from './components/SimulationCanvas';
import { SerialDrawer } from './components/SerialDrawer';
import { LandingPage } from './components/LandingPage';

const STORAGE_KEY = 'voltuno_workspace_v1';
const THEME_KEY = 'voltuno_theme_v1';

interface SavedWorkspace {
  templateId: string;
  code: string;
  diagram: DiagramData;
  installedLibs?: string[];
}

function encodeShareState(payload: SavedWorkspace): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeShareState(hash: string): SavedWorkspace | null {
  try {
    const clean = hash.replace(/^#voltuno=/, '');
    if (!clean) return null;
    const b64 = clean.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as SavedWorkspace;
    if (parsed && typeof parsed.code === 'string' && parsed.diagram?.parts) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

function loadInitialWorkspace(): SavedWorkspace {
  if (typeof window !== 'undefined') {
    if (window.location.hash.startsWith('#voltuno=')) {
      const fromHash = decodeShareState(window.location.hash);
      if (fromHash) return fromHash;
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedWorkspace;
        if (parsed && typeof parsed.code === 'string' && Array.isArray(parsed.diagram?.parts)) {
          return parsed;
        }
      }
    } catch {
      // ignore corrupted storage
    }
  }
  const tpl = STARTER_TEMPLATES.find((t) => t.id === 'traffic-light') ?? STARTER_TEMPLATES[0];
  return {
    templateId: tpl.id,
    code: tpl.code,
    diagram: structuredClone(tpl.diagram),
    installedLibs: LIBRARY_CATALOG.filter((l) => l.installedByDefault).map((l) => l.id),
  };
}

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const INITIAL_SNAPSHOT: SimulationSnapshot = {
  running: false,
  paused: false,
  elapsedMs: 0,
  unoLeds: { on: false, l: 0, tx: 0, rx: 0 },
  pins: {},
  parts: {},
  error: null,
  errorLine: null,
  statusText: 'Ready',
};

export default function App() {
  const initialRef = useRef<SavedWorkspace | null>(null);
  if (!initialRef.current) initialRef.current = loadInitialWorkspace();

  const [view, setView] = useState<'landing' | 'simulator'>(() => {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#voltuno=')) {
      return 'simulator';
    }
    return 'landing';
  });
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      return window.localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [templateId, setTemplateId] = useState<string>(initialRef.current.templateId);
  const [code, setCode] = useState<string>(initialRef.current.code);
  const [diagram, setDiagram] = useState<DiagramData>(initialRef.current.diagram);
  const [installedLibs, setInstalledLibs] = useState<string[]>(
    initialRef.current.installedLibs ||
      LIBRARY_CATALOG.filter((l) => l.installedByDefault).map((l) => l.id)
  );
  const [unsaved, setUnsaved] = useState(false);

  // Layout state
  const [splitPct, setSplitPct] = useState(44);
  const [serialOpen, setSerialOpen] = useState(true);
  const [serialHeight] = useState(168);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [muted, setMuted] = useState(true);
  const [baudRate, setBaudRate] = useState(9600);
  const [fitTrigger, setFitTrigger] = useState(0);
  const [mobileTab, setMobileTab] = useState<'code' | 'circuit' | 'serial'>('circuit');
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Simulation runtime state
  const [snapshot, setSnapshot] = useState<SimulationSnapshot>(INITIAL_SNAPSHOT);
  const [serialEntries, setSerialEntries] = useState<SerialEntry[]>([]);
  const [plotterSamples, setPlotterSamples] = useState<PlotterSample[]>([]);

  // Toast
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  // Engine instance
  const engineRef = useRef<ArduinoSimulationEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new ArduinoSimulationEngine(diagram, {
      onSnapshot: (snap) => setSnapshot(snap),
      onSerial: (entry) =>
        setSerialEntries((prev) => (prev.length > 350 ? [...prev.slice(-300), entry] : [...prev, entry])),
      onPlot: (sample) =>
        setPlotterSamples((prev) => (prev.length > 240 ? [...prev.slice(-200), sample] : [...prev, sample])),
    });
  }

  // Sync theme attribute on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // noop
    }
  }, [theme]);

  // Keep engine synced with live diagram changes
  useEffect(() => {
    engineRef.current?.updateDiagram(diagram);
  }, [diagram]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      engineRef.current?.stop();
    };
  }, []);

  const handleSaveLocal = useCallback(() => {
    try {
      const payload: SavedWorkspace = { templateId, code, diagram, installedLibs };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      setUnsaved(false);
      showToast('Saved workspace to browser storage');
    } catch {
      showToast('Could not save to localStorage');
    }
  }, [templateId, code, diagram, installedLibs, showToast]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveLocal();
      } else if (e.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleSaveLocal]);

  // Resizable vertical divider between Code Editor and Simulation Canvas
  const workspaceRef = useRef<HTMLDivElement>(null);
  const startSplitDrag = (e: React.PointerEvent) => {
    e.preventDefault();
    const onMove = (ev: PointerEvent) => {
      const rect = workspaceRef.current?.getBoundingClientRect();
      if (!rect) return;
      const pct = ((ev.clientX - rect.left) / rect.width) * 100;
      setSplitPct(Math.max(24, Math.min(68, pct)));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleSelectTemplate = (tpl: StarterTemplate) => {
    engineRef.current?.stop();
    setSerialEntries([]);
    setPlotterSamples([]);
    setTemplateId(tpl.id);
    setCode(tpl.code);
    setDiagram(structuredClone(tpl.diagram));
    if (isMobile) {
      setMobileTab('circuit');
    }
    requestAnimationFrame(() => {
      setFitTrigger((n) => n + 1);
    });
    setUnsaved(false);
    showToast(`Loaded: ${tpl.name} — Click Play to run!`);
  };

  const handlePlay = () => {
    setSerialEntries([]);
    setPlotterSamples([]);
    setSerialOpen(true);
    engineRef.current?.start(code);
  };

  const handleStop = () => {
    engineRef.current?.stop();
  };

  const handleResetBoard = () => {
    setSerialEntries([]);
    setPlotterSamples([]);
    if (snapshot.running) {
      engineRef.current?.start(code);
      showToast('Arduino Uno reset & restarted');
    } else {
      engineRef.current?.stop();
      showToast('Board state reset');
    }
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    buzzerAudio.setMuted(next);
    showToast(next ? 'Buzzer audio muted' : 'Buzzer audio enabled');
  };

  const handleShare = async () => {
    try {
      const encoded = encodeShareState({ templateId, code, diagram, installedLibs });
      const url = `${window.location.origin}${window.location.pathname}#voltuno=${encoded}`;
      window.history.replaceState(null, '', `#voltuno=${encoded}`);
      await navigator.clipboard.writeText(url);
      showToast('Shareable VoltUno link copied to clipboard!');
    } catch {
      showToast('Updated URL hash with circuit state');
    }
  };

  const handleAddComponent = (type: ComponentType, attrs?: Record<string, string | number | boolean>) => {
    const id = `${type.replace(/-/g, '')}_${Math.random().toString(36).slice(2, 6)}`;
    const count = diagram.parts.length;
    const newPart = {
      id,
      type,
      left: 120 + ((count * 34) % 320),
      top: 40 + ((count * 26) % 240),
      rotate: 0,
      attrs: attrs ? { ...attrs } : undefined,
    };
    setDiagram((prev) => ({
      ...prev,
      parts: [...prev.parts, newPart],
    }));
    setUnsaved(true);
    showToast(`Added ${type}`);
  };

  const handleMovePart = useCallback((partId: string, left: number, top: number) => {
    setDiagram((prev) => ({
      ...prev,
      parts: prev.parts.map((p) => (p.id === partId ? { ...p, left, top } : p)),
    }));
    setUnsaved(true);
  }, []);

  const handleUpdatePartAttrs = useCallback(
    (partId: string, attrs: Record<string, string | number | boolean>) => {
      setDiagram((prev) => ({
        ...prev,
        parts: prev.parts.map((p) =>
          p.id === partId ? { ...p, attrs: { ...(p.attrs || {}), ...attrs } } : p
        ),
      }));
      setUnsaved(true);
    },
    []
  );

  const handleRotatePart = useCallback((partId: string) => {
    setDiagram((prev) => ({
      ...prev,
      parts: prev.parts.map((p) =>
        p.id === partId ? { ...p, rotate: ((p.rotate || 0) + 90) % 360 } : p
      ),
    }));
    setUnsaved(true);
  }, []);

  const handleDeletePart = useCallback((partId: string) => {
    setDiagram((prev) => ({
      ...prev,
      parts: prev.parts.filter((p) => p.id !== partId),
      connections: prev.connections.filter(
        (w) => !w.from.startsWith(`${partId}:`) && !w.to.startsWith(`${partId}:`)
      ),
    }));
    setUnsaved(true);
  }, []);

  const handleAddWire = useCallback(
    (from: string, to: string, color: string) => {
      const exists = diagram.connections.some(
        (w) => (w.from === from && w.to === to) || (w.from === to && w.to === from)
      );
      if (exists) {
        showToast('Pins already connected');
        return;
      }
      const id = `w_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      setDiagram((prev) => ({
        ...prev,
        connections: [...prev.connections, { id, from, to, color }],
      }));
      setUnsaved(true);
    },
    [diagram.connections, showToast]
  );

  const handleUpdateWireColor = useCallback((wireId: string, color: string) => {
    setDiagram((prev) => ({
      ...prev,
      connections: prev.connections.map((w) => (w.id === wireId ? { ...w, color } : w)),
    }));
    setUnsaved(true);
  }, []);

  const handleDeleteWire = useCallback((wireId: string) => {
    setDiagram((prev) => ({
      ...prev,
      connections: prev.connections.filter((w) => w.id !== wireId),
    }));
    setUnsaved(true);
  }, []);

  const handleClearWires = () => {
    setDiagram((prev) => ({ ...prev, connections: [] }));
    setUnsaved(true);
    showToast('Cleared all wires');
  };

  const handleClearCanvas = () => {
    engineRef.current?.stop();
    setDiagram((prev) => ({
      ...prev,
      parts: prev.parts.filter((p) => p.type === 'arduino-uno'),
      connections: [],
    }));
    setUnsaved(true);
    showToast('Cleared canvas components and wires');
  };

  const handlePartInputChange = useCallback((partId: string, patch: Partial<PartRuntimeState>) => {
    engineRef.current?.updatePartInput(partId, patch);
  }, []);

  const handleToggleLib = (id: string) => {
    setInstalledLibs((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      showToast(prev.includes(id) ? 'Library removed' : 'Library installed');
      return next;
    });
    setUnsaved(true);
  };

  const handleInsertInclude = (header: string) => {
    const line = `#include <${header}>`;
    if (code.includes(line)) {
      showToast(`${header} is already included`);
      return;
    }
    setCode(`${line}\n${code}`);
    setUnsaved(true);
    showToast(`Added ${line}`);
  };

  const handleLaunchSimulator = useCallback(() => {
    setView('simulator');
    requestAnimationFrame(() => {
      setFitTrigger((n) => n + 1);
    });
  }, []);

  const handleOpenLanding = useCallback(() => {
    engineRef.current?.stop();
    setView('landing');
  }, []);

  if (view === 'landing') {
    return (
      <LandingPage
        onLaunchSimulator={handleLaunchSimulator}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />
    );
  }

  return (
    <div
      className="h-[100dvh] w-full max-w-full flex flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      {/* Section 1: Top Navbar */}
      <TopNavbar
        templates={STARTER_TEMPLATES}
        activeTemplateId={templateId}
        onSelectTemplate={handleSelectTemplate}
        onSaveLocal={handleSaveLocal}
        onExportIno={() => {
          triggerDownload('sketch.ino', code, 'text/plain;charset=utf-8');
          showToast('Exported sketch.ino');
        }}
        onExportDiagram={() => {
          triggerDownload('diagram.json', JSON.stringify(diagram, null, 2), 'application/json');
          showToast('Exported diagram.json');
        }}
        onShare={handleShare}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        unsaved={unsaved}
        running={snapshot.running}
        onPlay={handlePlay}
        onStop={handleStop}
        onOpenLanding={handleOpenLanding}
      />

      {/* Sections 2 & 3: Desktop Split-Screen / Mobile Single-Pane Workspace */}
      <main ref={workspaceRef} className="flex-1 flex flex-row min-h-0 min-w-0 overflow-hidden relative">
        <style>{`
          @media (min-width: 768px) {
            .voltuno-editor-pane { width: ${splitPct}% !important; }
            .voltuno-canvas-pane { width: ${100 - splitPct}% !important; }
          }
        `}</style>

        {/* Left Pane: Code Editor (full-width on mobile when mobileTab === 'code') */}
        <div
          className={`voltuno-editor-pane h-full w-full min-w-0 min-h-0 shrink-0 ${
            mobileTab === 'code' ? 'flex flex-col' : 'hidden'
          } md:flex md:flex-col`}
        >
          <CodeEditorPane
            code={code}
            onCodeChange={(next) => {
              setCode(next);
              setUnsaved(true);
            }}
            diagram={diagram}
            onApplyDiagram={(next) => {
              setDiagram(next);
              setUnsaved(true);
            }}
            installedLibs={installedLibs}
            onToggleLib={handleToggleLib}
            onInsertInclude={handleInsertInclude}
            error={snapshot.error}
            errorLine={snapshot.errorLine}
            onToast={showToast}
          />
        </div>

        {/* Resizable Splitter Sash (desktop only) */}
        <div
          onPointerDown={startSplitDrag}
          className="hidden md:flex w-[5px] shrink-0 cursor-col-resize items-center justify-center group z-20 -mx-[2px]"
          title="Drag to resize panes"
        >
          <div
            className="w-[1px] h-full transition-colors group-hover:w-[2px]"
            style={{ backgroundColor: 'var(--border-subtle)' }}
          />
        </div>

        {/* Right Pane: Simulation Canvas + Serial Drawer */}
        <div
          className={`voltuno-canvas-pane flex-1 md:flex-none h-full min-w-0 min-h-0 flex-col ${
            mobileTab === 'circuit' || mobileTab === 'serial' ? 'flex' : 'hidden'
          } md:flex`}
        >
          <div
            className={`flex-1 min-h-0 relative ${
              mobileTab === 'circuit' ? 'block' : 'hidden'
            } md:block`}
          >
            <SimulationCanvas
              diagram={diagram}
              snapshot={snapshot}
              muted={muted}
              onToggleMute={handleToggleMute}
              onPlay={handlePlay}
              onStop={handleStop}
              onTogglePause={() => engineRef.current?.togglePause()}
              onStep={() => engineRef.current?.stepOnce()}
              onResetBoard={handleResetBoard}
              onMovePart={handleMovePart}
              onUpdatePartAttrs={handleUpdatePartAttrs}
              onRotatePart={handleRotatePart}
              onDeletePart={handleDeletePart}
              onAddComponent={handleAddComponent}
              onAddWire={handleAddWire}
              onUpdateWireColor={handleUpdateWireColor}
              onDeleteWire={handleDeleteWire}
              onClearWires={handleClearWires}
              onClearCanvas={handleClearCanvas}
              onPartInputChange={handlePartInputChange}
              drawerOpen={drawerOpen}
              onToggleDrawer={setDrawerOpen}
              fitTrigger={fitTrigger}
            />
          </div>

          {/* Section 4: Collapsible Serial Drawer (Desktop) / Full-Pane Serial Tab (Mobile) */}
          <div className={`${mobileTab === 'serial' ? 'flex flex-1 min-h-0' : 'hidden'} md:block`}>
            <SerialDrawer
              open={serialOpen || (isMobile && mobileTab === 'serial')}
              onToggleOpen={() => setSerialOpen((v) => !v)}
              height={serialHeight}
              entries={serialEntries}
              plotterSamples={plotterSamples}
              baudRate={baudRate}
              onBaudChange={setBaudRate}
              onSend={(text) => engineRef.current?.sendSerialInput(text)}
              onClear={() => {
                setSerialEntries([]);
                setPlotterSamples([]);
              }}
              running={snapshot.running}
              fullScreen={isMobile && mobileTab === 'serial'}
            />
          </div>
        </div>
      </main>

      {/* Mobile Bottom 3-Tab Workspace Switcher */}
      <nav
        className="md:hidden shrink-0 border-t px-2.5 pt-1.5 select-none z-30"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-subtle)',
          paddingBottom: 'calc(0.45rem + env(safe-area-inset-bottom, 0px))',
        }}
        aria-label="Workspace tabs"
      >
        <div
          className="grid grid-cols-3 gap-1 p-1 rounded-2xl border"
          style={{
            backgroundColor: 'var(--bg-editor)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          {(
            [
              { id: 'code' as const, label: 'Code', icon: Code2 },
              { id: 'circuit' as const, label: 'Circuit', icon: Cpu },
              { id: 'serial' as const, label: 'Serial', icon: Terminal },
            ]
          ).map((t) => {
            const active = mobileTab === t.id;
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setMobileTab(t.id);
                  if (t.id === 'circuit') {
                    setFitTrigger((n) => n + 1);
                  }
                }}
                className="h-10 rounded-xl flex items-center justify-center gap-1.5 text-[13px] font-semibold transition-all active:scale-95"
                style={{
                  backgroundColor: active ? 'var(--accent-lime)' : 'transparent',
                  color: active ? 'var(--accent-lime-ink)' : 'var(--text-secondary)',
                }}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{t.label}</span>
                {t.id === 'serial' && serialEntries.length > 0 && !active && (
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: 'var(--accent-orange)' }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Notification */}
      {toast && (
        <div
          className="animate-fade-slide-in fixed bottom-20 md:bottom-12 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full border text-[12px] font-semibold flex items-center gap-2 pointer-events-none max-w-[calc(100vw-24px)]"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--accent-lime)',
            color: 'var(--text-primary)',
            boxShadow: 'var(--shadow-float)',
          }}
        >
          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: 'var(--accent-lime)' }} />
          <span className="truncate">{toast}</span>
        </div>
      )}
    </div>
  );
}
