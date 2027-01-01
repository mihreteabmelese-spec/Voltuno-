import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Maximize2,
  MoreVertical,
  Pause,
  Play,
  Plus,
  RotateCw,
  RotateCcw,
  Square,
  StepForward,
  Trash2,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ComponentType,
  DiagramData,
  DiagramPart,
  LED_COLOR_MAP,
  LedColor,
  PartRuntimeState,
  SimulationSnapshot,
  WIRE_COLOR_OPTIONS,
} from '../types/simulator';
import { formatOhms, getComponentDef, getPinAbsolutePos } from '../data/components';
import { PartVisual } from './PartVisual';
import { ComponentDrawer } from './ComponentDrawer';

interface SimulationCanvasProps {
  diagram: DiagramData;
  snapshot: SimulationSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPlay: () => void;
  onStop: () => void;
  onTogglePause: () => void;
  onStep: () => void;
  onResetBoard: () => void;
  onMovePart: (partId: string, left: number, top: number) => void;
  onUpdatePartAttrs: (partId: string, attrs: Record<string, string | number | boolean>) => void;
  onRotatePart: (partId: string) => void;
  onDeletePart: (partId: string) => void;
  onAddComponent: (type: ComponentType, attrs?: Record<string, string | number | boolean>) => void;
  onAddWire: (from: string, to: string, color: string) => void;
  onUpdateWireColor: (wireId: string, color: string) => void;
  onDeleteWire: (wireId: string) => void;
  onClearWires: () => void;
  onClearCanvas: () => void;
  onPartInputChange: (partId: string, patch: Partial<PartRuntimeState>) => void;
  drawerOpen: boolean;
  onToggleDrawer: (open: boolean) => void;
  fitTrigger?: number;
}

function formatTimer(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  const rem = Math.floor(ms % 1000);
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(rem).padStart(3, '0')}`;
}

// Compute a neat orthogonal smooth-cornered SVG path between two pins
function buildWirePath(
  a: { x: number; y: number },
  b: { x: number; y: number },
  indexOffset = 0
): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const r = 10;
  const spread = ((indexOffset % 5) - 2) * 8;

  if (Math.abs(dx) < 12 || Math.abs(dy) < 12) {
    return `M ${a.x} ${a.y} L ${b.x} ${b.y}`;
  }

  // Orthogonal elbow routing with rounded corners
  const midY = (a.y + b.y) / 2 + spread;
  const dirX = dx > 0 ? 1 : -1;
  const dirY1 = midY > a.y ? 1 : -1;
  const dirY2 = b.y > midY ? 1 : -1;
  const cr = Math.min(r, Math.abs(dx) / 2, Math.abs(midY - a.y) / 2, Math.abs(b.y - midY) / 2);

  return [
    `M ${a.x} ${a.y}`,
    `L ${a.x} ${midY - dirY1 * cr}`,
    `Q ${a.x} ${midY} ${a.x + dirX * cr} ${midY}`,
    `L ${b.x - dirX * cr} ${midY}`,
    `Q ${b.x} ${midY} ${b.x} ${midY + dirY2 * cr}`,
    `L ${b.x} ${b.y}`,
  ].join(' ');
}

export const SimulationCanvas: React.FC<SimulationCanvasProps> = ({
  diagram,
  snapshot,
  muted,
  onToggleMute,
  onPlay,
  onStop,
  onTogglePause,
  onStep,
  onResetBoard,
  onMovePart,
  onUpdatePartAttrs,
  onRotatePart,
  onDeletePart,
  onAddComponent,
  onAddWire,
  onUpdateWireColor,
  onDeleteWire,
  onClearWires,
  onClearCanvas,
  onPartInputChange,
  drawerOpen,
  onToggleDrawer,
  fitTrigger = 0,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1.25);
  const [pan, setPan] = useState({ x: 60, y: 60 });
  const [isPanning, setIsPanning] = useState(false);
  const [wireColor, setWireColor] = useState<string>(WIRE_COLOR_OPTIONS[0].hex);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const [wiringFrom, setWiringFrom] = useState<string | null>(null);
  const [pointerWorld, setPointerWorld] = useState<{ x: number; y: number } | null>(null);
  const [hoveredPin, setHoveredPin] = useState<{
    key: string;
    partId: string;
    pinId: string;
    label: string;
    x: number;
    y: number;
    isUno: boolean;
  } | null>(null);
  const [confirmClear, setConfirmClear] = useState<'wires' | 'canvas' | null>(null);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('voltuno_onboarding_dismissed_v1') !== '1';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
        setConfirmClear(null);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const dismissOnboarding = () => {
    setShowOnboarding(false);
    try {
      window.localStorage.setItem('voltuno_onboarding_dismissed_v1', '1');
    } catch {
      // noop
    }
  };

  // Dragging & multi-touch gesture refs
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{
    startDist: number;
    startZoom: number;
    startMidX: number;
    startMidY: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);
  const dragRef = useRef<{
    mode: 'part' | 'pan';
    partId?: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const clientToWorld = useCallback(
    (clientX: number, clientY: number) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return {
        x: (clientX - rect.left - pan.x) / zoom,
        y: (clientY - rect.top - pan.y) / zoom,
      };
    },
    [pan, zoom]
  );

  // Fit circuit/board cleanly: ~88% width on mobile, ~72% on desktop
  const fitToScreen = useCallback(() => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width < 40 || rect.height < 40 || diagram.parts.length === 0) return;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of diagram.parts) {
      const def = getComponentDef(p.type);
      minX = Math.min(minX, p.left - 18);
      minY = Math.min(minY, p.top - 22);
      maxX = Math.max(maxX, p.left + def.width + 18);
      maxY = Math.max(maxY, p.top + def.height + 18);
    }
    const isMobile = rect.width < 768;
    const bw = Math.max(180, maxX - minX);
    const bh = Math.max(160, maxY - minY);
    const targetW = rect.width * (isMobile ? 0.88 : 0.72);
    const targetH = rect.height * (isMobile ? 0.68 : 0.72);
    const minScale = isMobile ? 0.38 : 0.55;
    const scale = Math.max(minScale, Math.min(2.1, Math.min(targetW / bw, targetH / bh)));
    setZoom(Number(scale.toFixed(2)));
    setPan({
      x: (rect.width - bw * scale) / 2 - minX * scale,
      y: (rect.height - bh * scale) / 2 - minY * scale + (isMobile ? -8 : 12),
    });
  }, [diagram.parts]);

  // Fit on initial mount (wait for ResizeObserver measurement so first paint is exact)
  const didInitialFitRef = useRef(false);
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      if (!didInitialFitRef.current && entries[0]?.contentRect.width > 40) {
        didInitialFitRef.current = true;
        fitToScreen();
      }
    });
    ro.observe(el);
    const fallback = window.setTimeout(() => {
      if (!didInitialFitRef.current) {
        didInitialFitRef.current = true;
        fitToScreen();
      }
    }, 60);
    return () => {
      ro.disconnect();
      window.clearTimeout(fallback);
    };
  }, [fitToScreen]);

  // Re-fit smoothly whenever a new Starter Template is selected
  useEffect(() => {
    if (fitTrigger > 0) {
      const t = window.setTimeout(fitToScreen, 30);
      return () => window.clearTimeout(t);
    }
  }, [fitTrigger, fitToScreen]);

  // Cancel wiring with Escape or delete selected item with Delete/Backspace
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') {
        setWiringFrom(null);
        setSelectedPartId(null);
        setSelectedWireId(null);
        setConfirmClear(null);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedWireId) {
          onDeleteWire(selectedWireId);
          setSelectedWireId(null);
        } else if (selectedPartId) {
          const p = diagram.parts.find((item) => item.id === selectedPartId);
          if (p && p.type !== 'arduino-uno') {
            onDeletePart(selectedPartId);
            setSelectedPartId(null);
          }
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedPartId, selectedWireId, diagram.parts, onDeletePart, onDeleteWire]);

  const partMap = useMemo(() => {
    const map = new Map<string, DiagramPart>();
    for (const p of diagram.parts) map.set(p.id, p);
    return map;
  }, [diagram.parts]);

  const resolvePinPos = useCallback(
    (ref: string): { x: number; y: number } | null => {
      const [partId, pinId] = ref.split(':');
      const part = partMap.get(partId);
      if (!part || !pinId) return null;
      return getPinAbsolutePos(part, pinId);
    },
    [partMap]
  );

  const handlePinClick = (e: React.MouseEvent, partId: string, pinId: string) => {
    e.stopPropagation();
    const key = `${partId}:${pinId}`;
    if (!wiringFrom) {
      setWiringFrom(key);
      setSelectedWireId(null);
      setSelectedPartId(null);
    } else if (wiringFrom === key) {
      setWiringFrom(null);
    } else {
      onAddWire(wiringFrom, key, wireColor);
      setWiringFrom(null);
    }
  };

  const beginPinchIfTwo = () => {
    if (activePointersRef.current.size !== 2) return;
    const pts = Array.from(activePointersRef.current.values());
    const dx = pts[1].x - pts[0].x;
    const dy = pts[1].y - pts[0].y;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) return;
    dragRef.current = null;
    setIsPanning(false);
    pinchRef.current = {
      startDist: dist,
      startZoom: zoomPanRef.current.zoom,
      startMidX: (pts[0].x + pts[1].x) / 2,
      startMidY: (pts[0].y + pts[1].y) / 2,
      startPanX: zoomPanRef.current.pan.x,
      startPanY: zoomPanRef.current.pan.y,
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointersRef.current.size === 2) {
      beginPinchIfTwo();
      return;
    }
    setSelectedPartId(null);
    setSelectedWireId(null);
    setConfirmClear(null);
    if (wiringFrom) {
      setWiringFrom(null);
      return;
    }
    setIsPanning(true);
    dragRef.current = {
      mode: 'pan',
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handlePartPointerDown = (e: React.PointerEvent, part: DiagramPart) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (wiringFrom) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointersRef.current.size === 2) {
      e.stopPropagation();
      beginPinchIfTwo();
      return;
    }
    e.stopPropagation();
    setSelectedPartId(part.id);
    setSelectedWireId(null);
    dragRef.current = {
      mode: 'part',
      partId: part.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: part.left,
      origY: part.top,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // 2-finger pinch-to-zoom + midpoint pan
    if (activePointersRef.current.size === 2 && pinchRef.current) {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const pr = pinchRef.current;
      const nextZoom = Number(
        Math.max(0.35, Math.min(2.8, pr.startZoom * (dist / pr.startDist))).toFixed(3)
      );
      const startLocalX = pr.startMidX - rect.left;
      const startLocalY = pr.startMidY - rect.top;
      const worldX = (startLocalX - pr.startPanX) / pr.startZoom;
      const worldY = (startLocalY - pr.startPanY) / pr.startZoom;
      setZoom(nextZoom);
      setPan({
        x: midX - rect.left - worldX * nextZoom,
        y: midY - rect.top - worldY * nextZoom,
      });
      return;
    }

    if (wiringFrom) {
      setPointerWorld(clientToWorld(e.clientX, e.clientY));
    }
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.startClientX;
    const dy = e.clientY - d.startClientY;
    if (d.mode === 'pan') {
      setPan({ x: d.origX + dx, y: d.origY + dy });
    } else if (d.mode === 'part' && d.partId) {
      onMovePart(d.partId, Math.round(d.origX + dx / zoom), Math.round(d.origY + dy / zoom));
    }
  };

  const handlePointerUp = (e?: React.PointerEvent<HTMLElement>) => {
    if (e) {
      activePointersRef.current.delete(e.pointerId);
    } else {
      activePointersRef.current.clear();
    }
    if (activePointersRef.current.size < 2) {
      pinchRef.current = null;
    }
    if (activePointersRef.current.size === 0) {
      dragRef.current = null;
      setIsPanning(false);
    }
  };

  // Smooth cursor-centered mouse-wheel & trackpad zoom (non-passive to block browser scroll/zoom)
  const zoomPanRef = useRef({ zoom, pan });
  useEffect(() => {
    zoomPanRef.current = { zoom, pan };
  }, [zoom, pan]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      // Allow scrolling inside ComponentDrawer cleanly without zooming canvas
      if ((e.target as HTMLElement)?.closest('[data-component-drawer]')) return;
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const { zoom: curZoom, pan: curPan } = zoomPanRef.current;
      const factor = Math.exp(-e.deltaY * 0.0018);
      const nextZoom = Number(Math.max(0.4, Math.min(2.8, curZoom * factor)).toFixed(3));
      const worldX = (cx - curPan.x) / curZoom;
      const worldY = (cy - curPan.y) / curZoom;
      setZoom(nextZoom);
      setPan({
        x: cx - worldX * nextZoom,
        y: cy - worldY * nextZoom,
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const wiringStartPos = wiringFrom ? resolvePinPos(wiringFrom) : null;
  const selectedPart = selectedPartId ? partMap.get(selectedPartId) || null : null;
  const selectedWire = selectedWireId
    ? diagram.connections.find((w) => w.id === selectedWireId) || null
    : null;

  return (
    <section
      ref={containerRef}
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
      className="relative h-full w-full overflow-hidden select-none canvas-dot-grid touch-none"
      style={{
        backgroundSize: `${22 * zoom}px ${22 * zoom}px`,
        backgroundPosition: `${pan.x}px ${pan.y}px`,
        cursor: wiringFrom ? 'crosshair' : isPanning ? 'grabbing' : 'grab',
      }}
    >
      {/* Floating Top-Left Pill Toolbar (Desktop: Play/Stop, Add +, Reset, More ⋮ | Mobile: Reset, More ⋮ since Play/Stop is in header & + is in bottom bar) */}
      <div
        className="absolute top-3 left-3 z-30 flex items-center gap-1.5 px-1.5 md:px-2 py-1.5 rounded-full border"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-float)',
        }}
        onPointerDown={(e) => e.stopPropagation()}
      >
        {/* Play / Stop Primary Action (desktop only; mobile header keeps it always visible) */}
        <div className="hidden md:flex items-center">
          {!snapshot.running ? (
            <button
              type="button"
              onClick={onPlay}
              className="btn-lime h-8 pl-3 pr-3.5 rounded-full flex items-center gap-1.5 text-[12px] font-bold tracking-wide"
              title="Start Simulation"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              PLAY
            </button>
          ) : (
            <button
              type="button"
              onClick={onStop}
              className="btn-orange h-8 pl-3 pr-3.5 rounded-full flex items-center gap-2 text-[12px] font-bold tracking-wide"
              title="Stop Simulation"
            >
              <span className="w-2 h-2 rounded-full bg-white animate-pulse-live" />
              <Square className="w-3 h-3 fill-current" />
              STOP
            </button>
          )}
        </div>

        {/* Live Status & Timer when running */}
        {snapshot.running && (
          <div
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono-code text-[11px] font-semibold"
            style={{ backgroundColor: 'var(--bg-editor)', color: 'var(--text-primary)' }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{
                backgroundColor: snapshot.paused ? 'var(--accent-lime)' : 'var(--accent-orange)',
              }}
            />
            <span
              className="uppercase text-[9.5px] tracking-wider"
              style={{ color: snapshot.paused ? 'var(--accent-lime)' : 'var(--accent-orange)' }}
            >
              {snapshot.paused ? 'PAUSED' : 'SIMULATING'}
            </span>
            <span className="tabular-nums opacity-90">{formatTimer(snapshot.elapsedMs)}</span>
          </div>
        )}

        <div className="hidden md:block w-[1px] h-5 mx-0.5" style={{ backgroundColor: 'var(--border-subtle)' }} />

        {/* Add Component (+) — desktop only here; mobile shows it in bottom floating bar */}
        <button
          type="button"
          onClick={() => onToggleDrawer(!drawerOpen)}
          className="hidden md:flex btn-lime h-8 w-8 rounded-full items-center justify-center"
          title="Add Component (+)"
          aria-label="Add Component"
        >
          <Plus className={`w-4 h-4 transition-transform ${drawerOpen ? 'rotate-45' : ''}`} strokeWidth={2.6} />
        </button>

        {/* Reset Board */}
        <button
          type="button"
          onClick={onResetBoard}
          className="btn-ghost-tactile h-8 w-8 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)]"
          style={{ color: 'var(--text-primary)' }}
          title="Reset Board"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        {/* Secondary Controls Dropdown (Pause, Step, Mute Audio, Clear) */}
        <div className="relative" ref={moreMenuRef}>
          <button
            type="button"
            onClick={() => {
              setMoreMenuOpen((v) => !v);
              setConfirmClear(null);
            }}
            className="btn-ghost-tactile h-8 w-8 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)]"
            style={{ color: 'var(--text-secondary)' }}
            title="More simulation controls"
            aria-label="More simulation controls"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {moreMenuOpen && (
            <div
              className="animate-fade-slide-in absolute left-0 top-10 w-52 rounded-2xl border py-1.5 z-50"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                boxShadow: 'var(--shadow-float)',
              }}
            >
              <button
                type="button"
                disabled={!snapshot.running}
                onClick={() => {
                  onTogglePause();
                  setMoreMenuOpen(false);
                }}
                className="w-full px-3 py-1.5 text-left text-[12px] flex items-center gap-2 hover:bg-[var(--bg-hover)] disabled:opacity-40"
              >
                {snapshot.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                {snapshot.paused ? 'Resume Simulation' : 'Pause Simulation'}
              </button>
              <button
                type="button"
                disabled={!snapshot.running}
                onClick={() => {
                  onStep();
                  setMoreMenuOpen(false);
                }}
                className="w-full px-3 py-1.5 text-left text-[12px] flex items-center gap-2 hover:bg-[var(--bg-hover)] disabled:opacity-40"
              >
                <StepForward className="w-3.5 h-3.5" />
                Step Once
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleMute();
                  setMoreMenuOpen(false);
                }}
                className="w-full px-3 py-1.5 text-left text-[12px] flex items-center gap-2 hover:bg-[var(--bg-hover)]"
              >
                {muted ? (
                  <VolumeX className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" style={{ color: 'var(--accent-lime)' }} />
                )}
                {muted ? 'Unmute Buzzer Audio' : 'Mute Buzzer Audio'}
              </button>
              <div className="my-1 border-t" style={{ borderColor: 'var(--border-subtle)' }} />
              {confirmClear ? (
                <div className="px-3 py-1.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (confirmClear === 'wires') onClearWires();
                      else onClearCanvas();
                      setConfirmClear(null);
                      setMoreMenuOpen(false);
                    }}
                    className="btn-orange flex-1 h-7 rounded-full text-[11px] font-bold"
                  >
                    Confirm {confirmClear === 'wires' ? 'Wires' : 'All'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(null)}
                    className="h-7 px-2.5 rounded-full text-[11px] hover:bg-[var(--bg-hover)]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    No
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setConfirmClear('wires')}
                    className="w-full px-3 py-1.5 text-left text-[12px] flex items-center gap-2 hover:bg-[var(--bg-hover)]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear All Wires
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear('canvas')}
                    className="w-full px-3 py-1.5 text-left text-[12px] flex items-center gap-2 hover:bg-[var(--bg-hover)]"
                    style={{ color: 'var(--accent-orange)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear Canvas
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Wiring instruction hint (thumb-friendly Cancel button for mobile & desktop) */}
      {wiringFrom && (
        <div
          className="animate-fade-slide-in absolute top-16 left-3 right-3 md:right-auto z-30 pl-3.5 pr-1.5 py-1.5 rounded-full border text-[12px] font-medium flex items-center justify-between md:justify-start gap-2.5"
          style={{
            backgroundColor: 'var(--bg-panel)',
            borderColor: 'var(--accent-lime)',
            color: 'var(--text-primary)',
            boxShadow: 'var(--shadow-float)',
          }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2.5 h-2.5 shrink-0 rounded-full border border-white/40" style={{ backgroundColor: wireColor }} />
            <span className="truncate">
              <span className="md:hidden">Tap destination pin to connect</span>
              <span className="hidden md:inline">
                Wiring from <code className="font-mono-code" style={{ color: 'var(--accent-lime)' }}>{wiringFrom}</code> — click a target pin
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setWiringFrom(null)}
            className="shrink-0 h-7 px-3 rounded-full text-[11.5px] font-bold border transition-colors hover:border-[var(--accent-orange)]"
            style={{
              backgroundColor: 'var(--bg-editor)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--accent-orange)',
            }}
          >
            Cancel
          </button>
        </div>
      )}

      {/* Selected Part Quick Inspector */}
      {selectedPart && selectedPart.type !== 'arduino-uno' && !drawerOpen && (
        <div
          className="animate-fade-slide-in absolute top-3 right-3 z-30 flex items-center gap-2 px-3 py-1.5 rounded-full border"
          style={{
            backgroundColor: 'var(--bg-panel)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-float)',
          }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <span className="text-[11.5px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            {getComponentDef(selectedPart.type).shortName}
          </span>

          {selectedPart.type === 'led' && (
            <div className="flex items-center gap-1 pl-1 border-l" style={{ borderColor: 'var(--border-subtle)' }}>
              {(Object.keys(LED_COLOR_MAP) as LedColor[]).map((ck) => (
                <button
                  key={ck}
                  type="button"
                  onClick={() => onUpdatePartAttrs(selectedPart.id, { color: ck })}
                  className="w-4 h-4 rounded-full"
                  title={LED_COLOR_MAP[ck].label}
                  style={{
                    backgroundColor: LED_COLOR_MAP[ck].body,
                    outline: (selectedPart.attrs?.color || 'red') === ck ? '2px solid var(--accent-lime)' : undefined,
                    outlineOffset: '1px',
                  }}
                />
              ))}
            </div>
          )}

          {selectedPart.type === 'resistor' && (
            <div className="flex items-center gap-1 pl-1 border-l" style={{ borderColor: 'var(--border-subtle)' }}>
              <input
                type="number"
                min={10}
                max={10000000}
                value={Number(selectedPart.attrs?.value ?? 220)}
                onChange={(e) =>
                  onUpdatePartAttrs(selectedPart.id, { value: Math.max(10, Number(e.target.value) || 220) })
                }
                className="w-16 h-6 px-2 rounded-lg font-mono-code text-[11px] border outline-none focus:border-[var(--accent-lime)]"
                style={{
                  backgroundColor: 'var(--bg-editor)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
              <span className="font-mono-code text-[10px]" style={{ color: 'var(--text-muted)' }}>
                {formatOhms(Number(selectedPart.attrs?.value ?? 220))}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => onRotatePart(selectedPart.id)}
            className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)]"
            title="Rotate 90°"
            style={{ color: 'var(--text-secondary)' }}
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              onDeletePart(selectedPart.id);
              setSelectedPartId(null);
            }}
            className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)]"
            title="Delete component"
            style={{ color: 'var(--accent-orange)' }}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Selected Wire Quick Inspector */}
      {selectedWire && !drawerOpen && (
        <div
          className="animate-fade-slide-in absolute top-3 right-3 z-30 flex items-center gap-2 px-3 py-1.5 rounded-full border"
          style={{
            backgroundColor: 'var(--bg-panel)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-float)',
          }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <span className="font-mono-code text-[10.5px]" style={{ color: 'var(--text-secondary)' }}>
            Wire
          </span>
          <div className="flex items-center gap-1">
            {WIRE_COLOR_OPTIONS.map((c) => (
              <button
                key={c.hex}
                type="button"
                onClick={() => onUpdateWireColor(selectedWire.id, c.hex)}
                className="w-4 h-4 rounded-full border border-white/25"
                title={c.name}
                style={{
                  backgroundColor: c.hex,
                  outline: selectedWire.color === c.hex ? '2px solid var(--accent-lime)' : undefined,
                  outlineOffset: '1px',
                }}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              onDeleteWire(selectedWire.id);
              setSelectedWireId(null);
            }}
            className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)]"
            title="Delete wire"
            style={{ color: 'var(--accent-orange)' }}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* World Coordinate Transform Layer */}
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
        }}
      >
        {/* Parts Layer */}
        {diagram.parts.map((part) => {
          const def = getComponentDef(part.type);
          const isSelected = selectedPartId === part.id;
          const partState = snapshot.parts[part.id] || {};
          return (
            <div
              key={part.id}
              onPointerDown={(e) => handlePartPointerDown(e, part)}
              className="absolute"
              style={{
                left: part.left,
                top: part.top,
                width: def.width,
                height: def.height,
                transform: `rotate(${part.rotate || 0}deg)`,
                transformOrigin: 'center center',
                outline: isSelected ? '2px dashed #CCFF00' : undefined,
                outlineOffset: '6px',
                borderRadius: '6px',
                zIndex: part.type === 'breadboard' ? 1 : part.type === 'arduino-uno' ? 2 : 3,
              }}
            >
              <PartVisual
                part={part}
                state={partState}
                unoLeds={snapshot.unoLeds}
                running={snapshot.running}
                onResetUno={onResetBoard}
                onInputChange={(patch) => onPartInputChange(part.id, patch)}
              />
            </div>
          );
        })}

        {/* Wires SVG Layer */}
        <svg
          className="absolute top-0 left-0 pointer-events-none"
          style={{ overflow: 'visible', zIndex: 10 }}
          width="1"
          height="1"
        >
          {diagram.connections.map((wire, idx) => {
            const a = resolvePinPos(wire.from);
            const b = resolvePinPos(wire.to);
            if (!a || !b) return null;
            const d = buildWirePath(a, b, idx);
            const isSel = selectedWireId === wire.id;
            return (
              <g key={wire.id}>
                <path
                  d={d}
                  fill="none"
                  stroke="transparent"
                  strokeWidth="12"
                  className="wire-path-hit pointer-events-stroke"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedWireId(wire.id);
                    setSelectedPartId(null);
                  }}
                />
                <path
                  d={d}
                  fill="none"
                  stroke={isSel ? '#CCFF00' : wire.color}
                  strokeWidth={isSel ? 4.2 : 3.1}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="wire-path-visible"
                  style={{
                    pointerEvents: 'none',
                    filter: isSel
                      ? 'drop-shadow(0 0 6px rgba(204,255,0,0.85))'
                      : 'drop-shadow(0 1px 2px rgba(0,0,0,0.5))',
                  }}
                />
                {/* Terminal dots */}
                <circle cx={a.x} cy={a.y} r="3.2" fill={wire.color} stroke="#050505" strokeWidth="1" />
                <circle cx={b.x} cy={b.y} r="3.2" fill={wire.color} stroke="#050505" strokeWidth="1" />
              </g>
            );
          })}

          {/* Rubber-band wire preview */}
          {wiringStartPos && pointerWorld && (
            <path
              d={buildWirePath(wiringStartPos, pointerWorld, 0)}
              fill="none"
              stroke={wireColor}
              strokeWidth="3"
              strokeDasharray="6 4"
              strokeLinecap="round"
              opacity="0.9"
            />
          )}

          {/* Interactive Pin Hotspots (invisible 30px-equivalent thumb hit target for touch wiring) */}
          {diagram.parts.map((part) => {
            const def = getComponentDef(part.type);
            const hitR = part.type === 'breadboard' ? 6 : Math.max(9, 14 / zoom);
            return def.pins.map((pin) => {
              const abs = getPinAbsolutePos(part, pin.id);
              if (!abs) return null;
              const key = `${part.id}:${pin.id}`;
              const isStart = wiringFrom === key;
              const isHover = hoveredPin?.key === key;
              return (
                <g key={key}>
                  {/* Invisible generous touch target */}
                  <circle
                    cx={abs.x}
                    cy={abs.y}
                    r={hitR}
                    fill="transparent"
                    className="pointer-events-auto cursor-crosshair"
                    onPointerDown={(e) => e.stopPropagation()}
                    onMouseEnter={() =>
                      setHoveredPin({
                        key,
                        partId: part.id,
                        pinId: pin.id,
                        label: part.type === 'arduino-uno' ? pin.label : `${part.id}:${pin.label}`,
                        x: abs.x,
                        y: abs.y,
                        isUno: part.type === 'arduino-uno',
                      })
                    }
                    onMouseLeave={() => setHoveredPin(null)}
                    onClick={(e) => handlePinClick(e, part.id, pin.id)}
                  />
                  {/* Visible pin highlight ring when hovered or actively wiring */}
                  {(isStart || isHover) && (
                    <circle
                      cx={abs.x}
                      cy={abs.y}
                      r={6.2}
                      fill={isStart ? wireColor : '#CCFF00'}
                      fillOpacity={0.85}
                      stroke="#CCFF00"
                      strokeWidth="1.6"
                      style={{ pointerEvents: 'none' }}
                    />
                  )}
                </g>
              );
            });
          })}

          {/* Rich Interactive Pinout Hover Tooltip */}
          {hoveredPin && (() => {
            const pid = hoveredPin.pinId.replace('.2', '');
            let capability = 'Signal';
            let stateStr = snapshot.running ? 'ACTIVE' : 'IDLE';
            let accent = '#CCFF00';

            if (hoveredPin.isUno) {
              if (pid === '5V' || pid === 'VIN') {
                capability = 'Power';
                stateStr = snapshot.running ? '5.0V RAIL' : '5.0V';
                accent = '#E03B16';
              } else if (pid === '3.3V') {
                capability = 'Power';
                stateStr = snapshot.running ? '3.3V RAIL' : '3.3V';
                accent = '#E03B16';
              } else if (pid.startsWith('GND')) {
                capability = 'Power';
                stateStr = '0.0V GND';
                accent = '#9ca3af';
              } else if (pid === 'RESET' || pid === 'IOREF' || pid === 'AREF') {
                capability = 'Control';
                stateStr = pid === 'RESET' ? 'Active LOW' : 'Reference';
                accent = '#c49cff';
              } else if (/^A[0-5]$/.test(pid)) {
                capability = pid === 'A4' ? 'Analog / SDA' : pid === 'A5' ? 'Analog / SCL' : 'Analog In';
                const pState = snapshot.pins[pid];
                if (snapshot.running && pState) {
                  stateStr = pState.mode === 'OUTPUT'
                    ? (pState.digital ? 'HIGH • 5V' : 'LOW • 0V')
                    : `ADC ${pState.analog}`;
                } else {
                  stateStr = '10-bit ADC';
                }
                accent = '#5cd6ff';
              } else if (['3', '5', '6', '9', '10', '11'].includes(pid)) {
                capability = 'Digital / PWM ~';
                const pState = snapshot.pins[pid];
                if (snapshot.running && pState) {
                  if (pState.mode === 'OUTPUT' && pState.pwm > 0 && pState.pwm < 255) {
                    stateStr = `PWM ${pState.pwm}/255`;
                  } else {
                    stateStr = pState.digital ? 'HIGH • 5V' : 'LOW • 0V';
                  }
                } else {
                  stateStr = '0–255 PWM';
                }
                accent = '#CCFF00';
              } else {
                capability = 'Digital I/O';
                const pState = snapshot.pins[pid];
                if (snapshot.running && pState) {
                  stateStr = pState.digital ? 'HIGH • 5V' : 'LOW • 0V';
                } else {
                  stateStr = '5V Logic';
                }
                accent = '#CCFF00';
              }
            }

            const title = hoveredPin.label;
            const sub = hoveredPin.isUno ? `${capability} · ${stateStr}` : 'Click to connect wire';
            const boxW = Math.max(132, Math.max(title.length * 8.2, sub.length * 6.3) + 26);
            const boxH = hoveredPin.isUno ? 38 : 26;

            return (
              <g
                transform={`translate(${hoveredPin.x}, ${hoveredPin.y - (hoveredPin.isUno ? 27 : 20)})`}
                style={{ pointerEvents: 'none' }}
              >
                <rect
                  x={-boxW / 2}
                  y={-boxH / 2 - 4}
                  width={boxW}
                  height={boxH}
                  rx="8"
                  fill="#050505"
                  fillOpacity="0.96"
                  stroke={accent}
                  strokeWidth="1.2"
                />
                <text
                  x="0"
                  y={hoveredPin.isUno ? -7 : 0}
                  textAnchor="middle"
                  fill="#FFFCFC"
                  fontSize="11.5"
                  fontFamily="'JetBrains Mono', 'Fira Code', monospace"
                  fontWeight="700"
                >
                  {title}
                </text>
                {hoveredPin.isUno && (
                  <text
                    x="0"
                    y="8"
                    textAnchor="middle"
                    fill={accent}
                    fontSize="9.5"
                    fontFamily="'JetBrains Mono', 'Fira Code', monospace"
                    fontWeight="600"
                  >
                    {sub}
                  </text>
                )}
              </g>
            );
          })()}
        </svg>
      </div>

      {/* Optional & Dismissible Onboarding Tip Bar (Bottom-Left, desktop) */}
      {showOnboarding && !wiringFrom && (
        <div
          className="animate-fade-slide-in hidden md:flex absolute bottom-3 left-3 z-20 max-w-[440px] items-center gap-2.5 px-3.5 py-2 rounded-full border text-[11.5px]"
          style={{
            backgroundColor: 'var(--bg-panel)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-float)',
            color: 'var(--text-secondary)',
          }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: 'var(--accent-lime)' }} />
          <span className="leading-snug">
            <strong style={{ color: 'var(--text-primary)' }}>1.</strong> Pick a Starter Template or write code{' '}
            <span style={{ color: 'var(--accent-lime)' }}>→</span>{' '}
            <strong style={{ color: 'var(--text-primary)' }}>2.</strong> Click <strong style={{ color: 'var(--accent-lime)' }}>+</strong> to add parts{' '}
            <span style={{ color: 'var(--accent-lime)' }}>→</span>{' '}
            <strong style={{ color: 'var(--text-primary)' }}>3.</strong> Hit <strong style={{ color: 'var(--accent-lime)' }}>Play</strong> to simulate.
          </span>
          <button
            type="button"
            onClick={dismissOnboarding}
            className="shrink-0 h-5 px-2 rounded-full text-[10px] font-bold flex items-center gap-1 border hover:border-[var(--accent-lime)] transition-colors"
            style={{
              backgroundColor: 'var(--bg-editor)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            Got it
            <X className="w-2.5 h-2.5" />
          </button>
        </div>
      )}

      {/* Floating Bottom Canvas Controls (Mobile: centered compact 40x40 touch bar | Desktop: bottom-right) */}
      <div
        className="absolute bottom-3 inset-x-3 md:inset-x-auto md:right-3 z-30 flex items-center justify-between md:justify-end gap-2"
        onPointerDown={(e) => e.stopPropagation()}
      >
        {/* Mobile Add Component (+) button */}
        <button
          type="button"
          onClick={() => onToggleDrawer(!drawerOpen)}
          className="md:hidden btn-lime w-10 h-10 rounded-full shrink-0 flex items-center justify-center shadow-lg"
          style={{ boxShadow: '0 6px 20px rgba(204,255,0,0.28)' }}
          title="Add Component (+)"
          aria-label="Add Component"
        >
          <Plus className={`w-5 h-5 transition-transform ${drawerOpen ? 'rotate-45' : ''}`} strokeWidth={2.6} />
        </button>

        {/* Wire Color Picker */}
        <div
          className="flex items-center gap-1.5 px-2.5 h-10 md:h-9 rounded-full border overflow-x-auto max-w-[156px] sm:max-w-none"
          style={{
            backgroundColor: 'var(--bg-panel)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-float)',
          }}
          title="Active Wire Color"
        >
          <span className="hidden sm:inline text-[10px] font-mono-code uppercase tracking-wider mr-0.5" style={{ color: 'var(--text-muted)' }}>
            Wire
          </span>
          {WIRE_COLOR_OPTIONS.map((c) => {
            const active = wireColor === c.hex;
            return (
              <button
                key={c.hex}
                type="button"
                onClick={() => setWireColor(c.hex)}
                title={`${c.name} wire`}
                aria-label={`${c.name} wire color`}
                className="w-5 h-5 md:w-4 md:h-4 shrink-0 rounded-full transition-transform hover:scale-115"
                style={{
                  backgroundColor: c.hex,
                  border: '1px solid rgba(255,255,255,0.28)',
                  outline: active ? '2px solid var(--accent-lime)' : undefined,
                  outlineOffset: '2px',
                }}
              />
            );
          })}
        </div>

        {/* Zoom Controls (40x40 touch targets on mobile) */}
        <div
          className="flex items-center gap-0.5 px-1 h-10 md:h-9 rounded-full border shrink-0"
          style={{
            backgroundColor: 'var(--bg-panel)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-float)',
          }}
        >
          <button
            type="button"
            onClick={() => {
              const rect = containerRef.current?.getBoundingClientRect();
              const nextZoom = Number(Math.max(0.35, zoom * 0.85).toFixed(2));
              if (rect) {
                const cx = rect.width / 2;
                const cy = rect.height / 2;
                const wx = (cx - pan.x) / zoom;
                const wy = (cy - pan.y) / zoom;
                setPan({ x: cx - wx * nextZoom, y: cy - wy * nextZoom });
              }
              setZoom(nextZoom);
            }}
            className="w-9 h-9 md:w-7 md:h-7 rounded-full flex items-center justify-center transition-colors hover:bg-[var(--bg-hover)] active:scale-90"
            style={{ color: 'var(--text-primary)' }}
            title="Zoom Out"
            aria-label="Zoom Out"
          >
            <ZoomOut className="w-4 h-4 md:w-3.5 md:h-3.5" />
          </button>
          <span className="hidden sm:inline font-mono-code text-[10.5px] w-10 text-center tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => {
              const rect = containerRef.current?.getBoundingClientRect();
              const nextZoom = Number(Math.min(2.8, zoom * 1.18).toFixed(2));
              if (rect) {
                const cx = rect.width / 2;
                const cy = rect.height / 2;
                const wx = (cx - pan.x) / zoom;
                const wy = (cy - pan.y) / zoom;
                setPan({ x: cx - wx * nextZoom, y: cy - wy * nextZoom });
              }
              setZoom(nextZoom);
            }}
            className="w-9 h-9 md:w-7 md:h-7 rounded-full flex items-center justify-center transition-colors hover:bg-[var(--bg-hover)] active:scale-90"
            style={{ color: 'var(--text-primary)' }}
            title="Zoom In"
            aria-label="Zoom In"
          >
            <ZoomIn className="w-4 h-4 md:w-3.5 md:h-3.5" />
          </button>
          <div className="w-[1px] h-4 mx-0.5" style={{ backgroundColor: 'var(--border-subtle)' }} />
          <button
            type="button"
            onClick={fitToScreen}
            className="w-9 h-9 md:w-7 md:h-7 rounded-full flex items-center justify-center transition-colors hover:bg-[var(--bg-hover)] active:scale-90"
            style={{ color: 'var(--accent-lime)' }}
            title="Fit to Screen"
            aria-label="Fit to Screen"
          >
            <Maximize2 className="w-4 h-4 md:w-3.5 md:h-3.5" />
          </button>
        </div>
      </div>

      {/* Component Picker Slide-in Drawer */}
      <ComponentDrawer
        open={drawerOpen}
        onClose={() => onToggleDrawer(false)}
        onAddComponent={(type, attrs) => {
          onAddComponent(type, attrs);
          onToggleDrawer(false);
        }}
      />
    </section>
  );
};
