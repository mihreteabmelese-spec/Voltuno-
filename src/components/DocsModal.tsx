import React, { useState } from 'react';
import { Cpu, Terminal, X, Zap } from 'lucide-react';
import { API_REFERENCE, UNO_PINOUT_DOCS } from '../data/pinoutDocs';

interface DocsModalProps {
  open: boolean;
  onClose: () => void;
}

export const DocsModal: React.FC<DocsModalProps> = ({ open, onClose }) => {
  const [tab, setTab] = useState<'pinout' | 'api' | 'tips'>('pinout');

  if (!open) return null;

  const badgeColor = (t: string) => {
    switch (t) {
      case 'PWM':
        return { bg: 'rgba(204,255,0,0.16)', fg: 'var(--accent-lime)' };
      case 'Power':
        return { bg: 'rgba(224,59,22,0.18)', fg: 'var(--accent-orange)' };
      case 'Analog':
        return { bg: 'rgba(92,214,255,0.16)', fg: '#5cd6ff' };
      case 'Control':
        return { bg: 'rgba(196,156,255,0.16)', fg: '#c49cff' };
      default:
        return { bg: 'rgba(255,255,255,0.08)', fg: 'var(--text-secondary)' };
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop w-full max-w-3xl max-h-[85vh] rounded-xl border flex flex-col overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-float)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-5 py-3.5 border-b flex items-center justify-between shrink-0"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: 'var(--accent-lime)', color: 'var(--accent-lime-ink)' }}
            >
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold" style={{ color: 'var(--text-primary)' }}>
                Arduino Uno R3 Pinout Guide &amp; Simulator Docs
              </h2>
              <p className="text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>
                ATmega328P · 5V Logic · 16 MHz · Open VoltUno Reference
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[var(--bg-hover)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div
          className="px-5 flex items-center gap-1 border-b shrink-0"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-editor)' }}
        >
          {[
            { id: 'pinout' as const, label: 'Pinout Table', icon: Cpu },
            { id: 'api' as const, label: 'Supported API', icon: Terminal },
            { id: 'tips' as const, label: 'Wiring Tips', icon: Zap },
          ].map((t) => {
            const active = tab === t.id;
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className="px-3.5 py-2.5 text-[12px] font-semibold flex items-center gap-1.5 border-b-2 transition-colors"
                style={{
                  borderColor: active ? 'var(--accent-lime)' : 'transparent',
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
              >
                <Icon className="w-3.5 h-3.5" style={{ color: active ? 'var(--accent-lime)' : undefined }} />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'pinout' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead>
                  <tr className="border-b" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}>
                    <th className="py-2 pr-3 font-semibold">Pin</th>
                    <th className="py-2 pr-3 font-semibold">Type</th>
                    <th className="py-2 pr-3 font-semibold">Level</th>
                    <th className="py-2 pr-3 font-semibold">Primary Function</th>
                    <th className="py-2 font-semibold">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {UNO_PINOUT_DOCS.map((row) => {
                    const bc = badgeColor(row.type);
                    return (
                      <tr
                        key={row.pin}
                        className="border-b"
                        style={{ borderColor: 'var(--border-subtle)' }}
                      >
                        <td className="py-2 pr-3 font-mono-code font-bold whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>
                          {row.pin}
                        </td>
                        <td className="py-2 pr-3">
                          <span
                            className="px-1.5 py-0.5 rounded text-[10px] font-mono-code font-semibold"
                            style={{ backgroundColor: bc.bg, color: bc.fg }}
                          >
                            {row.type}
                          </span>
                        </td>
                        <td className="py-2 pr-3 font-mono-code whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
                          {row.voltage}
                        </td>
                        <td className="py-2 pr-3 font-medium" style={{ color: 'var(--text-primary)' }}>
                          {row.function}
                        </td>
                        <td className="py-2" style={{ color: 'var(--text-secondary)' }}>
                          {row.notes}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'api' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {API_REFERENCE.map((item) => (
                <div
                  key={item.sig}
                  className="p-3 rounded-lg border"
                  style={{ backgroundColor: 'var(--bg-editor)', borderColor: 'var(--border-subtle)' }}
                >
                  <code className="font-mono-code text-[12px] font-semibold" style={{ color: 'var(--accent-lime)' }}>
                    {item.sig}
                  </code>
                  <p className="text-[11.5px] mt-1" style={{ color: 'var(--text-secondary)' }}>
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          )}

          {tab === 'tips' && (
            <div className="space-y-3 text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
              <div className="p-3.5 rounded-lg border" style={{ backgroundColor: 'var(--bg-editor)', borderColor: 'var(--border-subtle)' }}>
                <h4 className="font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>1. Interactive Wiring</h4>
                <p>Click any pin circle on the Arduino Uno or any component to start a wire. Move your mouse to preview the live rubber-band route, then click a destination pin to connect. Click any existing wire to recolor or delete it.</p>
              </div>
              <div className="p-3.5 rounded-lg border" style={{ backgroundColor: 'var(--bg-editor)', borderColor: 'var(--border-subtle)' }}>
                <h4 className="font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>2. Keyboard Shortcuts</h4>
                <p><code className="font-mono-code text-[11px]" style={{ color: 'var(--accent-lime)' }}>Ctrl/Cmd + S</code> saves to browser storage. <code className="font-mono-code text-[11px]" style={{ color: 'var(--accent-lime)' }}>Esc</code> cancels active wire drawing or closes modals.</p>
              </div>
              <div className="p-3.5 rounded-lg border" style={{ backgroundColor: 'var(--bg-editor)', borderColor: 'var(--border-subtle)' }}>
                <h4 className="font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>3. Live Serial Plotter Format</h4>
                <p>Print values like <code className="font-mono-code text-[11px]" style={{ color: 'var(--accent-lime)' }}>Serial.print("Angle:"); Serial.println(pos);</code> or comma-separated numbers to plot multi-channel real-time waveforms in the bottom Serial Plotter tab.</p>
              </div>
              <div className="p-3.5 rounded-lg border" style={{ backgroundColor: 'var(--bg-editor)', borderColor: 'var(--border-subtle)' }}>
                <h4 className="font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>4. Open Public Simulator</h4>
                <p>Built by <strong style={{ color: 'var(--text-primary)' }}>Midaso Edasa</strong> — COMPUTER ENGINEERING &amp; ROBOTICS ENTHUSIAST. No account or sign-in required; share circuits directly via encoded URL links.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
