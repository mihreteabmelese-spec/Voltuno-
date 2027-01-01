import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Send,
  Terminal,
  Trash2,
} from 'lucide-react';
import { PlotterSample, SerialEntry } from '../types/simulator';

interface SerialDrawerProps {
  open: boolean;
  onToggleOpen: () => void;
  height: number;
  entries: SerialEntry[];
  plotterSamples: PlotterSample[];
  baudRate: number;
  onBaudChange: (b: number) => void;
  onSend: (text: string) => void;
  onClear: () => void;
  running: boolean;
  fullScreen?: boolean;
}

const BAUD_RATES = [9600, 19200, 38400, 57600, 115200];
const SERIES_COLORS = ['#CCFF00', '#E03B16', '#5cd6ff', '#c49cff', '#ffd166', '#22c55e'];

function formatMs(ms: number): string {
  const s = (ms / 1000).toFixed(3);
  return `${s.padStart(6, '0')}s`;
}

export const SerialDrawer: React.FC<SerialDrawerProps> = ({
  open,
  onToggleOpen,
  height,
  entries,
  plotterSamples,
  baudRate,
  onBaudChange,
  onSend,
  onClear,
  running,
  fullScreen = false,
}) => {
  const [tab, setTab] = useState<'monitor' | 'plotter'>('monitor');
  const [input, setInput] = useState('');
  const [showTimestamps, setShowTimestamps] = useState(true);
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && tab === 'monitor') {
      logEndRef.current?.scrollIntoView({ behavior: 'auto' });
    }
  }, [entries.length, open, tab]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setInput('');
  };

  // Compute plotter SVG paths
  const chartData = useMemo(() => {
    const recent = plotterSamples.slice(-120);
    const seriesSet = new Set<string>();
    for (const s of recent) {
      for (const k of Object.keys(s.values)) seriesSet.add(k);
    }
    const keys = Array.from(seriesSet).slice(0, 6);
    if (recent.length < 2 || keys.length === 0) {
      return { keys, min: 0, max: 100, paths: [] as Array<{ key: string; color: string; d: string; latest: number }> };
    }
    let min = Infinity;
    let max = -Infinity;
    for (const s of recent) {
      for (const k of keys) {
        const v = s.values[k];
        if (typeof v === 'number') {
          min = Math.min(min, v);
          max = Math.max(max, v);
        }
      }
    }
    if (!Number.isFinite(min) || !Number.isFinite(max)) {
      min = 0;
      max = 100;
    }
    if (max - min < 1) {
      min -= 5;
      max += 5;
    }
    const pad = (max - min) * 0.1;
    const yMin = min - pad;
    const yMax = max + pad;
    const W = 800;
    const H = 136;

    const paths = keys.map((key, idx) => {
      const pts: string[] = [];
      let latest = 0;
      recent.forEach((sample, i) => {
        const v = sample.values[key];
        if (typeof v !== 'number') return;
        latest = v;
        const x = (i / Math.max(1, recent.length - 1)) * W;
        const y = H - ((v - yMin) / (yMax - yMin)) * H;
        pts.push(`${pts.length === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
      });
      return {
        key,
        color: SERIES_COLORS[idx % SERIES_COLORS.length],
        d: pts.join(' '),
        latest,
      };
    });

    return { keys, min: Math.round(min), max: Math.round(max), paths };
  }, [plotterSamples]);

  return (
    <section
      className={`${fullScreen ? 'h-full flex-1' : 'shrink-0 border-t'} flex flex-col transition-all duration-200 min-h-0`}
      style={{
        height: fullScreen ? '100%' : open ? height : 38,
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Header Bar */}
      <div
        className="h-[38px] shrink-0 px-3 flex items-center justify-between gap-2 border-b select-none"
        style={{
          borderColor: open ? 'var(--border-subtle)' : 'transparent',
          backgroundColor: 'var(--bg-panel)',
        }}
      >
        <div className="flex items-center gap-1 h-full">
          <button
            type="button"
            onClick={() => {
              setTab('monitor');
              if (!open) onToggleOpen();
            }}
            className="h-full px-3 flex items-center gap-1.5 text-[13px] font-medium border-b-2 transition-colors"
            style={{
              borderColor: open && tab === 'monitor' ? 'var(--accent-lime)' : 'transparent',
              color: open && tab === 'monitor' ? 'var(--text-primary)' : 'var(--text-secondary)',
            }}
          >
            <Terminal className="w-3.5 h-3.5" style={{ color: open && tab === 'monitor' ? 'var(--accent-lime)' : undefined }} />
            Serial Monitor
            {entries.length > 0 && (
              <span
                className="font-mono-code text-[11px] px-1.5 rounded-full"
                style={{ backgroundColor: 'var(--bg-editor)', color: 'var(--text-muted)' }}
              >
                {entries.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('plotter');
              if (!open) onToggleOpen();
            }}
            className="h-full px-3 flex items-center gap-1.5 text-[13px] font-medium border-b-2 transition-colors"
            style={{
              borderColor: open && tab === 'plotter' ? 'var(--accent-lime)' : 'transparent',
              color: open && tab === 'plotter' ? 'var(--text-primary)' : 'var(--text-secondary)',
            }}
          >
            <Activity className="w-3.5 h-3.5" style={{ color: open && tab === 'plotter' ? 'var(--accent-lime)' : undefined }} />
            Serial Plotter
            {chartData.keys.length > 0 && (
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: 'var(--accent-lime)' }}
              />
            )}
          </button>
        </div>

        <div className="flex items-center gap-2">
          {open && tab === 'monitor' && (
            <>
              <label className="hidden sm:flex items-center gap-1 text-[10.5px] cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
                <input
                  type="checkbox"
                  checked={showTimestamps}
                  onChange={(e) => setShowTimestamps(e.target.checked)}
                  className="accent-[#CCFF00]"
                />
                Timestamps
              </label>
              <select
                value={baudRate}
                onChange={(e) => onBaudChange(Number(e.target.value))}
                className="h-6 rounded-lg px-2 text-[10.5px] font-mono-code border outline-none cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-editor)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
                aria-label="Baud rate"
              >
                {BAUD_RATES.map((b) => (
                  <option key={b} value={b}>
                    {b} baud
                  </option>
                ))}
              </select>
            </>
          )}
          {open && (
            <button
              type="button"
              onClick={onClear}
              className="h-6 px-2 rounded-lg flex items-center gap-1 text-[10.5px] hover:bg-[var(--bg-hover)] transition-colors"
              style={{ color: 'var(--text-secondary)' }}
              title="Clear serial output"
            >
              <Trash2 className="w-3 h-3" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}
          {!fullScreen && (
            <button
              type="button"
              onClick={onToggleOpen}
              className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] transition-colors"
              style={{ color: 'var(--text-secondary)' }}
              aria-label={open ? 'Collapse serial drawer' : 'Expand serial drawer'}
            >
              {open ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      {open && tab === 'monitor' && (
        <div className="flex-1 flex flex-col min-h-0" style={{ backgroundColor: 'var(--bg-canvas)' }}>
          <div className="flex-1 overflow-y-auto px-4 py-2.5 font-mono-code text-[13px] leading-relaxed">
            {entries.length === 0 ? (
              <div className="h-full flex items-center justify-center text-[13px]" style={{ color: 'var(--text-muted)' }}>
                {running ? 'Waiting for Serial.print() output...' : 'Press Play to start simulation and view Serial Monitor output.'}
              </div>
            ) : (
              entries.map((entry) => {
                const color =
                  entry.direction === 'err'
                    ? 'var(--accent-orange)'
                    : entry.direction === 'tx'
                      ? 'var(--accent-lime)'
                      : entry.direction === 'sys'
                        ? 'var(--text-muted)'
                        : 'var(--text-primary)';
                return (
                  <div key={entry.id} className="flex items-start gap-2.5 whitespace-pre-wrap break-all">
                    {showTimestamps && (
                      <span className="shrink-0 select-none text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                        [{formatMs(entry.timestamp)}]
                      </span>
                    )}
                    {entry.direction === 'tx' && (
                      <span className="shrink-0 text-[10.5px]" style={{ color: 'var(--accent-lime)' }}>
                        →
                      </span>
                    )}
                    <span style={{ color }}>{entry.text}</span>
                  </div>
                );
              })
            )}
            <div ref={logEndRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="shrink-0 p-2 border-t flex items-center gap-2"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-panel)' }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Send text to Arduino RX..."
              className="flex-1 h-10 md:h-9 px-3.5 rounded-xl font-mono-code text-[16px] md:text-[13px] border outline-none focus:border-[var(--accent-lime)] transition-colors"
              style={{
                backgroundColor: 'var(--bg-editor)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
            <button
              type="submit"
              disabled={!running}
              title={running ? 'Send message to Arduino RX' : 'Start simulation first to send serial data'}
              className="btn-lime h-9 px-4 rounded-full flex items-center gap-1.5 text-[13px] font-bold disabled:opacity-40"
            >
              <Send className="w-3 h-3" />
              Send
            </button>
          </form>
        </div>
      )}

      {open && tab === 'plotter' && (
        <div
          className="flex-1 flex flex-col min-h-0 p-2.5 relative"
          style={{ backgroundColor: 'var(--bg-canvas)' }}
        >
          {/* Legend */}
          <div className="flex items-center justify-between gap-2 mb-1.5 text-[10.5px] font-mono-code">
            <div className="flex items-center flex-wrap gap-3">
              {chartData.paths.length === 0 ? (
                <span style={{ color: 'var(--text-muted)' }}>
                  Print numeric values like <code style={{ color: 'var(--accent-lime)' }}>Raw:512 PWM:128</code> to plot live waveforms.
                </span>
              ) : (
                chartData.paths.map((p) => (
                  <div key={p.key} className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                    <span style={{ color: 'var(--text-secondary)' }}>{p.key}:</span>
                    <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                      {Number.isInteger(p.latest) ? p.latest : p.latest.toFixed(1)}
                    </span>
                  </div>
                ))
              )}
            </div>
            {chartData.paths.length > 0 && (
              <span style={{ color: 'var(--text-muted)' }}>
                Range [{chartData.min} .. {chartData.max}]
              </span>
            )}
          </div>

          {/* Chart */}
          <div
            className="flex-1 rounded-xl border relative overflow-hidden"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-editor)' }}
          >
            <svg viewBox="0 0 800 136" preserveAspectRatio="none" className="w-full h-full">
              {[0.25, 0.5, 0.75].map((r) => (
                <line
                  key={r}
                  x1="0"
                  y1={136 * r}
                  x2="800"
                  y2={136 * r}
                  stroke="var(--border-subtle)"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
              ))}
              {chartData.paths.map((p) => (
                <path
                  key={p.key}
                  d={p.d}
                  fill="none"
                  stroke={p.color}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>
          </div>
        </div>
      )}
    </section>
  );
};
