import React, { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { COMPONENT_CATALOG, COMPONENT_CATEGORIES } from '../data/components';
import { ComponentCategory, ComponentType } from '../types/simulator';

interface ComponentDrawerProps {
  open: boolean;
  onClose: () => void;
  onAddComponent: (type: ComponentType, attrs?: Record<string, string | number | boolean>) => void;
}

const LED_QUICK_COLORS: Array<{ id: string; hex: string; label: string }> = [
  { id: 'red', hex: '#E03B16', label: 'Red' },
  { id: 'green', hex: '#22c55e', label: 'Green' },
  { id: 'blue', hex: '#3b82f6', label: 'Blue' },
  { id: 'yellow', hex: '#CCFF00', label: 'Yellow' },
  { id: 'white', hex: '#FFFCFC', label: 'White' },
];

export const ComponentDrawer: React.FC<ComponentDrawerProps> = ({
  open,
  onClose,
  onAddComponent,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | ComponentCategory>('all');
  const [ledColor, setLedColor] = useState('red');

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.values(COMPONENT_CATALOG).filter((item) => {
      if (item.type === 'arduino-uno') return false;
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.keywords.some((k) => k.includes(q))
      );
    });
  }, [query, category]);

  if (!open) return null;

  return (
    <>
      {/* Mobile backdrop */}
      <div
        className="md:hidden fixed inset-0 z-40 bg-black/55 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        data-component-drawer="true"
        onPointerDown={(e) => e.stopPropagation()}
        className="animate-sheet-up md:animate-drawer-in fixed inset-x-0 bottom-0 max-h-[75dvh] rounded-t-2xl border-t md:absolute md:inset-x-auto md:top-3 md:right-3 md:bottom-3 md:w-[320px] md:max-h-none md:rounded-2xl md:border flex flex-col overflow-hidden z-50 md:z-40"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-float)',
        }}
      >
        {/* Mobile grab handle */}
        <div className="md:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full" style={{ backgroundColor: 'var(--border-strong)' }} />
        </div>

        {/* Header */}
        <div
          className="px-4 py-2.5 md:py-3 flex items-center justify-between border-b shrink-0"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <h3 className="text-[14px] md:text-[13.5px] font-bold" style={{ color: 'var(--text-primary)' }}>
              Component Library
            </h3>
            <p className="text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>
              Tap + to add any part to canvas
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 md:w-7 md:h-7 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] transition-colors"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Close component drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search */}
        <div className="p-3 border-b shrink-0" style={{ borderColor: 'var(--border-subtle)' }}>
          <div
            className="flex items-center gap-2 px-3 py-2 md:py-1.5 rounded-xl border"
            style={{
              backgroundColor: 'var(--bg-editor)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <Search className="w-4 h-4 md:w-3.5 md:h-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search LED, servo, HC-SR04..."
              className="w-full bg-transparent outline-none text-[16px] md:text-[13px]"
              style={{ color: 'var(--text-primary)' }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="rounded-full p-1 hover:bg-[var(--bg-hover)]"
                style={{ color: 'var(--text-muted)' }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Category filter tabs */}
          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {[{ id: 'all' as const, label: 'All' }, ...COMPONENT_CATEGORIES].map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className="px-3 py-1 md:px-2.5 md:py-0.5 rounded-full text-[11.5px] md:text-[11px] font-medium transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--accent-lime)' : 'var(--bg-editor)',
                    color: active ? 'var(--accent-lime-ink)' : 'var(--text-secondary)',
                    border: `1px solid ${active ? 'var(--accent-lime)' : 'var(--border-subtle)'}`,
                  }}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Component list: 2-column grid on mobile, single column on desktop */}
        <div className="flex-1 overflow-y-auto p-3 pb-6 md:pb-3 grid grid-cols-2 md:grid-cols-1 gap-2.5 content-start">
          {items.length === 0 ? (
            <div className="col-span-2 md:col-span-1 py-10 text-center text-[13px]" style={{ color: 'var(--text-muted)' }}>
              No components match &ldquo;{query}&rdquo;
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.type}
                className="group rounded-xl border p-3 transition-all hover:border-[var(--accent-lime)] flex flex-col justify-between gap-2"
                style={{
                  backgroundColor: 'var(--bg-editor)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[13px] font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>
                        {item.name}
                      </span>
                      <span
                        className="hidden md:inline text-[9.5px] font-mono-code uppercase px-1.5 py-0.5 rounded-full"
                        style={{ backgroundColor: 'var(--bg-panel)', color: 'var(--text-muted)' }}
                      >
                        {item.category}
                      </span>
                    </div>
                    <p className="text-[11px] leading-snug mt-1 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                      {item.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onAddComponent(
                        item.type,
                        item.type === 'led' ? { color: ledColor } : item.defaultAttrs
                      )
                    }
                    className="btn-lime w-9 h-9 md:w-7 md:h-7 rounded-full shrink-0 flex items-center justify-center"
                    title={`Add ${item.name}`}
                    aria-label={`Add ${item.name}`}
                  >
                    <Plus className="w-4 h-4" strokeWidth={2.6} />
                  </button>
                </div>

                {/* Quick color selector for standard LED */}
                {item.type === 'led' && (
                  <div className="flex items-center gap-2 mt-1 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                    <span className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>Color:</span>
                    {LED_QUICK_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setLedColor(c.id)}
                        title={c.label}
                        aria-label={`${c.label} LED`}
                        className="w-5 h-5 md:w-4 md:h-4 rounded-full transition-transform hover:scale-110"
                        style={{
                          backgroundColor: c.hex,
                          outline: ledColor === c.id ? '2px solid var(--accent-lime)' : '1px solid rgba(255,255,255,0.2)',
                          outlineOffset: '1px',
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
};
