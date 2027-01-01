import React, { useEffect, useRef } from 'react';
import {
  DiagramPart,
  LED_COLOR_MAP,
  LedColor,
  PartRuntimeState,
  UnoLedState,
} from '../types/simulator';
import { formatOhms, getComponentDef, getResistorColorBands } from '../data/components';
import { ArduinoUnoSvg } from './ArduinoUnoSvg';

interface PartVisualProps {
  part: DiagramPart;
  state: PartRuntimeState;
  unoLeds?: UnoLedState;
  running: boolean;
  onResetUno?: () => void;
  onInputChange?: (patch: Partial<PartRuntimeState>) => void;
}

const KEYPAD_KEYS = [
  ['1', '2', '3', 'A'],
  ['4', '5', '6', 'B'],
  ['7', '8', '9', 'C'],
  ['*', '0', '#', 'D'],
];

const DcMotorGraphic: React.FC<{ speed: number; width: number; height: number }> = ({
  speed,
  width,
  height,
}) => {
  const rotorRef = useRef<SVGGElement | null>(null);
  const angleRef = useRef(0);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (speed > 0.02) {
        angleRef.current = (angleRef.current + dt * speed * 1080) % 360;
        if (rotorRef.current) {
          rotorRef.current.setAttribute('transform', `rotate(${angleRef.current} 48 40)`);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [speed]);

  return (
    <svg width={width} height={height} viewBox="0 0 96 96" style={{ overflow: 'visible' }}>
      {/* Leads */}
      <line x1="34" y1="68" x2="34" y2="92" stroke="#b0b0b0" strokeWidth="2.5" />
      <line x1="62" y1="68" x2="62" y2="92" stroke="#b0b0b0" strokeWidth="2.5" />
      {/* Motor housing */}
      <circle cx="48" cy="40" r="32" fill="#2c3035" stroke="#525860" strokeWidth="2.5" />
      <circle cx="48" cy="40" r="26" fill="#3a3f46" stroke="#1e2124" strokeWidth="1.5" />
      {/* Spinning blades / rotor */}
      <g ref={rotorRef}>
        <rect x="44" y="16" width="8" height="48" rx="4" fill={speed > 0.05 ? '#CCFF00' : '#9ca3af'} opacity={speed > 0.05 ? 0.92 : 0.7} />
        <rect x="24" y="36" width="48" height="8" rx="4" fill={speed > 0.05 ? '#CCFF00' : '#9ca3af'} opacity={speed > 0.05 ? 0.92 : 0.7} />
        <circle cx="48" cy="40" r="7" fill="#1b1d20" stroke="#e5e7eb" strokeWidth="1.5" />
        <circle cx="48" cy="40" r="2.2" fill="#E03B16" />
      </g>
      <text x="48" y="80" textAnchor="middle" fill="#a8a8a8" fontSize="8" fontFamily="monospace">
        {Math.round(speed * 100)}% RPM
      </text>
      <text x="34" y="88" textAnchor="middle" fill="#E03B16" fontSize="7" fontFamily="monospace">+</text>
      <text x="62" y="88" textAnchor="middle" fill="#8a8a8a" fontSize="7" fontFamily="monospace">−</text>
    </svg>
  );
};

export const PartVisual: React.FC<PartVisualProps> = ({
  part,
  state,
  unoLeds,
  running,
  onResetUno,
  onInputChange,
}) => {
  const def = getComponentDef(part.type);

  if (part.type === 'arduino-uno') {
    return (
      <ArduinoUnoSvg
        leds={unoLeds || { on: running, l: 0, tx: 0, rx: 0 }}
        onResetClick={onResetUno}
      />
    );
  }

  if (part.type === 'led') {
    const colorKey = (String(part.attrs?.color || 'red') as LedColor) || 'red';
    const palette = LED_COLOR_MAP[colorKey] || LED_COLOR_MAP.red;
    const b = Math.max(0, Math.min(1, state.brightness ?? 0));
    const haloRadius = 18 + b * 44;

    return (
      <svg width={def.width} height={def.height} viewBox="0 0 48 70" style={{ overflow: 'visible' }}>
        <defs>
          <radialGradient id={`led-glow-${part.id}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={palette.core} stopOpacity={b * 0.95} />
            <stop offset="35%" stopColor={palette.glow} stopOpacity={b * 0.68} />
            <stop offset="70%" stopColor={palette.glow} stopOpacity={b * 0.22} />
            <stop offset="100%" stopColor={palette.glow} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`led-dome-${part.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={b > 0.1 ? palette.core : palette.body} stopOpacity={0.75 + b * 0.25} />
            <stop offset="55%" stopColor={palette.body} stopOpacity={0.45 + b * 0.55} />
            <stop offset="100%" stopColor={palette.dark} stopOpacity={0.85} />
          </linearGradient>
        </defs>

        {/* Radial light halo scaled smoothly by PWM brightness */}
        {b > 0.01 && (
          <circle
            cx="24"
            cy="24"
            r={haloRadius}
            fill={`url(#led-glow-${part.id})`}
            style={{ pointerEvents: 'none', transition: 'opacity 60ms linear' }}
          />
        )}

        {/* Legs: Cathode (left, shorter), Anode (right, bent/longer) */}
        <path d="M18 42 L18 66" stroke="#b5bcc4" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M30 42 L30 66" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
        <text x="14" y="61" fill="#888" fontSize="8" fontFamily="monospace">−</text>
        <text x="33" y="61" fill="#CCFF00" fontSize="8" fontFamily="monospace">+</text>

        {/* Translucent dome */}
        <path
          d="M11 39 L11 23 A13 13 0 0 1 37 23 L37 39 Z"
          fill={`url(#led-dome-${part.id})`}
          stroke={b > 0.15 ? palette.core : palette.dark}
          strokeWidth="1.2"
        />
        {/* Rim base */}
        <rect x="8.5" y="37" width="31" height="5.5" rx="2" fill={palette.dark} stroke={palette.body} strokeWidth="0.6" opacity="0.92" />

        {/* Internal emitter die */}
        <polygon points="18,37 18,28 24,28 22,37" fill="#707882" opacity="0.65" />
        <polygon points="27,37 27,30 30,27 30,37" fill="#88919c" opacity="0.65" />

        {/* Specular glass reflection */}
        <path d="M16 18 A8 8 0 0 1 22 13" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity={0.45 + b * 0.3} fill="none" />

        {/* Bright inner core when lit */}
        {b > 0.05 && (
          <ellipse
            cx="24"
            cy="24"
            rx={4 + b * 4}
            ry={5 + b * 4}
            fill={palette.core}
            opacity={b * 0.92}
            style={{ filter: `blur(${2 + b * 2}px)`, pointerEvents: 'none' }}
          />
        )}
      </svg>
    );
  }

  if (part.type === 'rgb-led') {
    const [r = 0, g = 0, b = 0] = state.rgb || [0, 0, 0];
    const intensity = Math.max(r, g, b);
    const rr = Math.round(r * 255);
    const gg = Math.round(g * 255);
    const bb = Math.round(b * 255);
    const mixColor = intensity > 0.02 ? `rgb(${rr}, ${gg}, ${bb})` : '#d4dbe4';

    return (
      <svg width={def.width} height={def.height} viewBox="0 0 68 74" style={{ overflow: 'visible' }}>
        <defs>
          <radialGradient id={`rgb-glow-${part.id}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={intensity * 0.9} />
            <stop offset="35%" stopColor={mixColor} stopOpacity={intensity * 0.72} />
            <stop offset="100%" stopColor={mixColor} stopOpacity="0" />
          </radialGradient>
        </defs>
        {intensity > 0.02 && (
          <circle cx="34" cy="26" r={22 + intensity * 38} fill={`url(#rgb-glow-${part.id})`} style={{ pointerEvents: 'none' }} />
        )}
        <line x1="14" y1="45" x2="14" y2="70" stroke="#b5bcc4" strokeWidth="2.2" />
        <line x1="28" y1="45" x2="28" y2="70" stroke="#cbd5e1" strokeWidth="2.2" />
        <line x1="42" y1="45" x2="42" y2="70" stroke="#b5bcc4" strokeWidth="2.2" />
        <line x1="54" y1="45" x2="54" y2="70" stroke="#b5bcc4" strokeWidth="2.2" />
        <text x="14" y="64" textAnchor="middle" fill="#ff5b5b" fontSize="7" fontFamily="monospace">R</text>
        <text x="28" y="64" textAnchor="middle" fill="#9ca3af" fontSize="6" fontFamily="monospace">−</text>
        <text x="42" y="64" textAnchor="middle" fill="#4ade80" fontSize="7" fontFamily="monospace">G</text>
        <text x="54" y="64" textAnchor="middle" fill="#60a5fa" fontSize="7" fontFamily="monospace">B</text>
        <path
          d="M17 42 L17 24 A17 17 0 0 1 51 24 L51 42 Z"
          fill={mixColor}
          fillOpacity={intensity > 0.02 ? 0.55 + intensity * 0.4 : 0.35}
          stroke={intensity > 0.02 ? mixColor : '#94a3b8'}
          strokeWidth="1.4"
        />
        <rect x="13" y="41" width="42" height="5" rx="2" fill="#cbd5e1" opacity="0.65" />
        <path d="M23 19 A10 10 0 0 1 30 12" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.65" />
      </svg>
    );
  }

  if (part.type === 'buzzer') {
    const freq = state.toneFreq ?? 0;
    const active = freq > 0;
    return (
      <svg width={def.width} height={def.height} viewBox="0 0 72 82" style={{ overflow: 'visible' }}>
        {active && (
          <>
            <circle cx="36" cy="36" r="28" fill="none" stroke="#CCFF00" strokeWidth="2" className="animate-sound-wave" />
            <circle cx="36" cy="36" r="28" fill="none" stroke="#E03B16" strokeWidth="1.8" className="animate-sound-wave-delayed" />
          </>
        )}
        <line x1="26" y1="62" x2="26" y2="78" stroke="#b5bcc4" strokeWidth="2.4" />
        <line x1="46" y1="62" x2="46" y2="78" stroke="#b5bcc4" strokeWidth="2.4" />
        <circle cx="36" cy="36" r="28" fill="#18181b" stroke={active ? '#CCFF00' : '#404045'} strokeWidth="2.2" />
        <circle cx="36" cy="36" r="21" fill="#232328" />
        <circle cx="36" cy="36" r="7" fill={active ? '#E03B16' : '#09090b'} stroke="#52525b" strokeWidth="1.4" />
        <text x="20" y="25" fill="#d4d4d8" fontSize="9" fontWeight="bold" fontFamily="monospace">+</text>
        <text x="36" y="54" textAnchor="middle" fill={active ? '#CCFF00' : '#71717a'} fontSize="7" fontFamily="monospace">
          {active ? `${Math.round(freq)}Hz` : 'PIEZO'}
        </text>
      </svg>
    );
  }

  if (part.type === 'seven-seg') {
    const s = state.segments || {};
    const segColor = (on?: boolean) => (on ? '#ff2f1a' : '#2a1a18');
    const segFilter = (on?: boolean) => (on ? 'drop-shadow(0 0 6px rgba(255,47,26,0.9))' : undefined);
    return (
      <svg width={def.width} height={def.height} viewBox="0 0 76 102" style={{ overflow: 'visible' }}>
        <rect x="4" y="10" width="68" height="82" rx="6" fill="#111114" stroke="#3f3f46" strokeWidth="1.8" />
        {/* Pins top/bottom */}
        {[14, 26, 38, 50, 62].map((x) => (
          <React.Fragment key={x}>
            <rect x={x - 1.5} y="4" width="3" height="6" fill="#cbd5e1" />
            <rect x={x - 1.5} y="92" width="3" height="6" fill="#cbd5e1" />
          </React.Fragment>
        ))}
        {/* Segments */}
        <polygon points="22,22 50,22 46,28 26,28" fill={segColor(s.A)} style={{ filter: segFilter(s.A) }} />
        <polygon points="52,24 56,28 53,48 48,46 50,29" fill={segColor(s.B)} style={{ filter: segFilter(s.B) }} />
        <polygon points="48,54 52,52 49,72 45,76 43,69" fill={segColor(s.C)} style={{ filter: segFilter(s.C) }} />
        <polygon points="18,74 44,74 41,80 21,80" fill={segColor(s.D)} style={{ filter: segFilter(s.D) }} />
        <polygon points="17,52 22,54 20,71 15,75 13,70" fill={segColor(s.E)} style={{ filter: segFilter(s.E) }} />
        <polygon points="20,24 25,29 23,46 18,48 16,44" fill={segColor(s.F)} style={{ filter: segFilter(s.F) }} />
        <polygon points="21,48 49,48 51,51 48,54 20,54 18,51" fill={segColor(s.G)} style={{ filter: segFilter(s.G) }} />
        <circle cx="58" cy="76" r="4" fill={segColor(s.DP)} style={{ filter: segFilter(s.DP) }} />
      </svg>
    );
  }

  if (part.type === 'lcd1602') {
    const lit = state.lcdBacklight ?? false;
    const lines = state.lcdLines || ['', ''];
    const row0 = (lines[0] || '').padEnd(16, ' ').slice(0, 16);
    const row1 = (lines[1] || '').padEnd(16, ' ').slice(0, 16);
    return (
      <svg width={def.width} height={def.height} viewBox="0 0 210 92" style={{ overflow: 'visible' }}>
        <rect x="10" y="4" width="196" height="84" rx="5" fill="#175c38" stroke="#0d3d24" strokeWidth="2" />
        {/* Mounting holes */}
        {[[18, 12], [198, 12], [18, 80], [198, 80]].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r="3.5" fill="#0d0d0f" stroke="#d4a843" strokeWidth="1.2" />
        ))}
        {/* I2C pins left */}
        {[26, 40, 54, 68].map((y, i) => (
          <g key={y}>
            <line x1="2" y1={y} x2="10" y2={y} stroke="#cbd5e1" strokeWidth="2.5" />
            <text x="14" y={y + 2.5} fill="#e5e7eb" fontSize="6" fontFamily="monospace">
              {['GND', 'VCC', 'SDA', 'SCL'][i]}
            </text>
          </g>
        ))}
        {/* Bezel & LCD screen */}
        <rect x="30" y="16" width="160" height="60" rx="3" fill="#18181b" stroke="#3f3f46" strokeWidth="1.5" />
        <rect
          x="38"
          y="23"
          width="144"
          height="46"
          rx="2"
          fill={lit ? '#78b81a' : '#2a3320'}
          style={{
            filter: lit ? 'drop-shadow(0 0 10px rgba(154, 224, 34, 0.45))' : undefined,
            transition: 'fill 160ms ease',
          }}
        />
        <text
          x="45"
          y="42"
          fill={lit ? '#102404' : '#3a452d'}
          fontSize="12.5"
          fontFamily="Consolas, 'JetBrains Mono', monospace"
          fontWeight="600"
          letterSpacing="0.8"
          xmlSpace="preserve"
        >
          {row0 || (running ? '                ' : 'VoltUno 16x2 I2C')}
        </text>
        <text
          x="45"
          y="60"
          fill={lit ? '#102404' : '#3a452d'}
          fontSize="12.5"
          fontFamily="Consolas, 'JetBrains Mono', monospace"
          fontWeight="600"
          letterSpacing="0.8"
          xmlSpace="preserve"
        >
          {row1 || (running ? '                ' : 'Addr: 0x27 Ready')}
        </text>
      </svg>
    );
  }

  if (part.type === 'servo') {
    const angle = Math.max(0, Math.min(180, state.angle ?? 90));
    // Map 0..180 deg to -90..90 deg horn rotation
    const rotDeg = angle - 90;
    return (
      <svg width={def.width} height={def.height} viewBox="0 0 112 96" style={{ overflow: 'visible' }}>
        {/* Wires */}
        <line x1="22" y1="68" x2="22" y2="92" stroke="#7c4a24" strokeWidth="3" />
        <line x1="36" y1="68" x2="36" y2="92" stroke="#E03B16" strokeWidth="3" />
        <line x1="50" y1="68" x2="50" y2="92" stroke="#f97316" strokeWidth="3" />
        {/* Mounting ears */}
        <rect x="6" y="34" width="100" height="10" rx="2" fill="#1e40af" />
        <circle cx="13" cy="39" r="2.6" fill="#09090b" />
        <circle cx="99" cy="39" r="2.6" fill="#09090b" />
        {/* Translucent blue SG90 body */}
        <rect x="18" y="20" width="76" height="52" rx="4" fill="#2563eb" stroke="#1d4ed8" strokeWidth="1.5" />
        <text x="26" y="61" fill="#dbeafe" fontSize="8" fontWeight="bold" fontFamily="monospace">
          SG90 {Math.round(angle)}°
        </text>
        {/* Gearbox boss */}
        <circle cx="72" cy="40" r="16" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1" />
        {/* Rotating white horn */}
        <g
          style={{
            transform: `rotate(${rotDeg}deg)`,
            transformOrigin: '72px 40px',
            transition: 'transform 140ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <path
            d="M66 40 A6 6 0 1 1 78 40 L75 6 Q72 2 69 6 Z"
            fill="#f8fafc"
            stroke="#94a3b8"
            strokeWidth="1"
          />
          <circle cx="72" cy="26" r="1.4" fill="#94a3b8" />
          <circle cx="72" cy="18" r="1.4" fill="#94a3b8" />
          <circle cx="72" cy="10" r="1.4" fill="#94a3b8" />
        </g>
        <circle cx="72" cy="40" r="4" fill="#e2e8f0" stroke="#64748b" strokeWidth="1" />
      </svg>
    );
  }

  if (part.type === 'dc-motor') {
    return <DcMotorGraphic speed={running ? state.speed ?? 0 : 0} width={def.width} height={def.height} />;
  }

  if (part.type === 'pushbutton') {
    const pressed = Boolean(state.pressed);
    return (
      <svg
        width={def.width}
        height={def.height}
        viewBox="0 0 60 60"
        style={{ overflow: 'visible', cursor: 'pointer' }}
        onPointerDown={(e) => {
          e.stopPropagation();
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // noop
          }
          onInputChange?.({ pressed: true });
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
          try {
            e.currentTarget.releasePointerCapture(e.pointerId);
          } catch {
            // noop
          }
          onInputChange?.({ pressed: false });
        }}
        onPointerCancel={() => onInputChange?.({ pressed: false })}
      >
        {/* 4 tactile pins */}
        <rect x="2" y="13" width="12" height="6" rx="1" fill="#cbd5e1" />
        <rect x="46" y="13" width="12" height="6" rx="1" fill="#cbd5e1" />
        <rect x="2" y="41" width="12" height="6" rx="1" fill="#cbd5e1" />
        <rect x="46" y="41" width="12" height="6" rx="1" fill="#cbd5e1" />
        {/* Housing */}
        <rect x="12" y="10" width="36" height="40" rx="4" fill="#d4d4d8" stroke="#52525b" strokeWidth="1.5" />
        <rect x="15" y="13" width="30" height="34" rx="2" fill="#27272a" />
        {/* Cap with tactile press-down animation */}
        <circle
          cx="30"
          cy="30"
          r={pressed ? 11.2 : 12.2}
          fill={pressed ? '#b92e0f' : '#E03B16'}
          stroke={pressed ? '#CCFF00' : '#ff6b4a'}
          strokeWidth={pressed ? 2 : 1.4}
          style={{ transition: 'all 70ms ease' }}
        />
        <circle
          cx="30"
          cy="30"
          r={pressed ? 8 : 9}
          fill={pressed ? '#e03b16' : '#f24b26'}
          style={{ transition: 'all 70ms ease' }}
        />
      </svg>
    );
  }

  if (part.type === 'slide-switch') {
    const on = Boolean(state.switchOn);
    return (
      <svg
        width={def.width}
        height={def.height}
        viewBox="0 0 66 44"
        style={{ overflow: 'visible', cursor: 'pointer' }}
        onClick={(e) => {
          e.stopPropagation();
          onInputChange?.({ switchOn: !on });
        }}
      >
        <line x1="16" y1="28" x2="16" y2="40" stroke="#cbd5e1" strokeWidth="3" />
        <line x1="33" y1="28" x2="33" y2="40" stroke="#cbd5e1" strokeWidth="3" />
        <line x1="50" y1="28" x2="50" y2="40" stroke="#cbd5e1" strokeWidth="3" />
        <rect x="8" y="10" width="50" height="20" rx="3" fill="#27272a" stroke="#71717a" strokeWidth="1.5" />
        <rect x="13" y="14" width="40" height="12" rx="2" fill="#09090b" />
        <rect
          x={on ? 35 : 14}
          y="12"
          width="17"
          height="16"
          rx="2"
          fill={on ? '#CCFF00' : '#a1a1aa'}
          style={{ transition: 'all 140ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
        <text x="33" y="7" textAnchor="middle" fill={on ? '#CCFF00' : '#71717a'} fontSize="7" fontFamily="monospace">
          {on ? 'ON' : 'OFF'}
        </text>
      </svg>
    );
  }

  if (part.type === 'potentiometer') {
    const val = state.potValue ?? 512;
    const knobDeg = -135 + (val / 1023) * 270;
    return (
      <div className="relative" style={{ width: def.width, height: def.height }}>
        <svg width={def.width} height={def.height} viewBox="0 0 72 82" style={{ overflow: 'visible' }}>
          <line x1="18" y1="62" x2="18" y2="78" stroke="#cbd5e1" strokeWidth="2.4" />
          <line x1="36" y1="62" x2="36" y2="78" stroke="#cbd5e1" strokeWidth="2.4" />
          <line x1="54" y1="62" x2="54" y2="78" stroke="#cbd5e1" strokeWidth="2.4" />
          <rect x="8" y="8" width="56" height="56" rx="8" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1.5" />
          <circle cx="36" cy="36" r="21" fill="#18181b" stroke="#52525b" strokeWidth="2" />
          <g style={{ transform: `rotate(${knobDeg}deg)`, transformOrigin: '36px 36px', transition: 'transform 60ms linear' }}>
            <circle cx="36" cy="36" r="15" fill="#27272a" />
            <line x1="36" y1="36" x2="36" y2="21" stroke="#CCFF00" strokeWidth="3" strokeLinecap="round" />
          </g>
          <text x="18" y="72" textAnchor="middle" fill="#a1a1aa" fontSize="6" fontFamily="monospace">GND</text>
          <text x="36" y="72" textAnchor="middle" fill="#CCFF00" fontSize="6" fontFamily="monospace">SIG</text>
          <text x="54" y="72" textAnchor="middle" fill="#E03B16" fontSize="6" fontFamily="monospace">VCC</text>
        </svg>
        <div
          className="absolute -top-7 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded px-1.5 py-0.5 bg-[#111111]/95 border border-[#262626]"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <input
            type="range"
            min={0}
            max={1023}
            value={val}
            onChange={(e) => onInputChange?.({ potValue: Number(e.target.value) })}
            className="volt-slider w-16"
            aria-label="Potentiometer dial"
          />
          <span className="font-mono-code text-[9px] text-[#CCFF00] w-7 text-right">{val}</span>
        </div>
      </div>
    );
  }

  if (part.type === 'keypad4x4') {
    const activeKey = state.activeKey;
    return (
      <div
        className="relative rounded-lg border border-[#3f3f46] bg-[#16161a] p-2 select-none"
        style={{ width: def.width, height: def.height }}
      >
        <div className="grid grid-cols-4 gap-1.5">
          {KEYPAD_KEYS.flat().map((key) => {
            const isLetter = /[A-D]/.test(key);
            const isActive = activeKey === key;
            return (
              <button
                key={key}
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onInputChange?.({ activeKey: key, lastKey: key });
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  onInputChange?.({ activeKey: null });
                }}
                onPointerCancel={() => {
                  onInputChange?.({ activeKey: null });
                }}
                onPointerLeave={() => {
                  if (isActive) onInputChange?.({ activeKey: null });
                }}
                className="h-6 rounded font-mono-code text-[11px] font-bold transition-transform active:scale-90 touch-none"
                style={{
                  backgroundColor: isActive ? '#CCFF00' : isLetter ? '#E03B16' : '#263859',
                  color: isActive ? '#050505' : '#FFFCFC',
                  border: '1px solid rgba(255,255,255,0.16)',
                }}
              >
                {key}
              </button>
            );
          })}
        </div>
        <div className="absolute bottom-0 left-0 right-0 flex justify-around px-2">
          {['R1', 'R2', 'R3', 'R4', 'C1', 'C2', 'C3', 'C4'].map((l) => (
            <div key={l} className="flex flex-col items-center">
              <span className="text-[5.5px] font-mono-code text-[#888]">{l}</span>
              <div className="w-[2px] h-2 bg-[#cbd5e1]" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (part.type === 'ultrasonic') {
    const dist = state.distanceCm ?? 42;
    return (
      <div className="relative" style={{ width: def.width, height: def.height }}>
        <svg width={def.width} height={def.height} viewBox="0 0 124 78" style={{ overflow: 'visible' }}>
          {[35, 53, 71, 89].map((x, i) => (
            <g key={x}>
              <line x1={x} y1="58" x2={x} y2="74" stroke="#cbd5e1" strokeWidth="2.4" />
              <text x={x} y="55" textAnchor="middle" fill="#e2e8f0" fontSize="6" fontFamily="monospace">
                {['VCC', 'TRIG', 'ECHO', 'GND'][i]}
              </text>
            </g>
          ))}
          <rect x="6" y="8" width="112" height="52" rx="4" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1.4" />
          {/* Sonar eyes */}
          <circle cx="34" cy="30" r="17" fill="#d4d4d8" stroke="#71717a" strokeWidth="1.8" />
          <circle cx="34" cy="30" r="12" fill="#27272a" />
          <circle cx="90" cy="30" r="17" fill="#d4d4d8" stroke="#71717a" strokeWidth="1.8" />
          <circle cx="90" cy="30" r="12" fill="#27272a" />
          <text x="62" y="18" textAnchor="middle" fill="#dbeafe" fontSize="6" fontFamily="monospace">HC-SR04</text>
          <rect x="55" y="25" width="14" height="20" rx="2" fill="#d4d4d8" opacity="0.85" />
          {running && (
            <path
              d="M28 6 Q34 0 40 6 M84 6 Q90 0 96 6"
              stroke="#CCFF00"
              strokeWidth="1.6"
              fill="none"
              opacity="0.7"
            />
          )}
        </svg>
        <div
          className="absolute -top-7 left-1/2 -translate-x-1/2 flex items-center gap-1.5 rounded px-2 py-0.5 bg-[#111111]/95 border border-[#262626] whitespace-nowrap"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <input
            type="range"
            min={2}
            max={200}
            value={dist}
            onChange={(e) => onInputChange?.({ distanceCm: Number(e.target.value) })}
            className="volt-slider w-20"
            aria-label="Ultrasonic distance in cm"
          />
          <span className="font-mono-code text-[9.5px] text-[#CCFF00]">{dist}cm</span>
        </div>
      </div>
    );
  }

  if (part.type === 'dht22') {
    const temp = state.temperature ?? 24.5;
    const hum = state.humidity ?? 52;
    return (
      <div className="relative" style={{ width: def.width, height: def.height }}>
        <svg width={def.width} height={def.height} viewBox="0 0 74 98" style={{ overflow: 'visible' }}>
          {[18, 31, 43, 56].map((x) => (
            <line key={x} x1={x} y1="74" x2={x} y2="94" stroke="#cbd5e1" strokeWidth="2.2" />
          ))}
          <rect x="8" y="8" width="58" height="68" rx="4" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="1.6" />
          {/* Ventilation grid */}
          {Array.from({ length: 5 }).map((_, r) =>
            Array.from({ length: 4 }).map((__, c) => (
              <rect
                key={`${r}-${c}`}
                x={16 + c * 11}
                y={18 + r * 8}
                width="8"
                height="5"
                rx="1"
                fill="#334155"
              />
            ))
          )}
          <text x="37" y="68" textAnchor="middle" fill="#0f172a" fontSize="8" fontWeight="bold" fontFamily="monospace">
            DHT22
          </text>
        </svg>
        <div
          className="absolute -top-11 left-1/2 -translate-x-1/2 flex flex-col gap-0.5 rounded px-2 py-1 bg-[#111111]/95 border border-[#262626] whitespace-nowrap"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-1">
            <span className="font-mono-code text-[8px] text-[#E03B16] w-7">{temp.toFixed(0)}°C</span>
            <input
              type="range"
              min={-10}
              max={60}
              value={temp}
              onChange={(e) => onInputChange?.({ temperature: Number(e.target.value) })}
              className="volt-slider w-14"
            />
          </div>
          <div className="flex items-center gap-1">
            <span className="font-mono-code text-[8px] text-[#3b82f6] w-7">{hum.toFixed(0)}%</span>
            <input
              type="range"
              min={0}
              max={100}
              value={hum}
              onChange={(e) => onInputChange?.({ humidity: Number(e.target.value) })}
              className="volt-slider w-14"
            />
          </div>
        </div>
      </div>
    );
  }

  if (part.type === 'ldr') {
    const light = state.lightLevel ?? 60;
    return (
      <div className="relative" style={{ width: def.width, height: def.height }}>
        <svg width={def.width} height={def.height} viewBox="0 0 68 74" style={{ overflow: 'visible' }}>
          {[18, 34, 50].map((x) => (
            <line key={x} x1={x} y1="54" x2={x} y2="70" stroke="#cbd5e1" strokeWidth="2.2" />
          ))}
          <rect x="8" y="8" width="52" height="46" rx="6" fill="#172554" stroke="#3b82f6" strokeWidth="1.4" />
          <circle
            cx="34"
            cy="28"
            r="15"
            fill="#d97706"
            stroke="#fef08a"
            strokeWidth="1.5"
            style={{ filter: light > 65 ? `drop-shadow(0 0 ${Math.round(light / 10)}px rgba(204,255,0,0.75))` : undefined }}
          />
          <path d="M24 24 Q34 16 44 24 Q34 32 24 28 Q34 40 44 32" stroke="#78350f" strokeWidth="1.8" fill="none" />
          <text x="34" y="50" textAnchor="middle" fill="#e2e8f0" fontSize="6.5" fontFamily="monospace">LDR</text>
        </svg>
        <div
          className="absolute -top-7 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded px-1.5 py-0.5 bg-[#111111]/95 border border-[#262626] whitespace-nowrap"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <input
            type="range"
            min={0}
            max={100}
            value={light}
            onChange={(e) => onInputChange?.({ lightLevel: Number(e.target.value) })}
            className="volt-slider w-14"
          />
          <span className="font-mono-code text-[8.5px] text-[#CCFF00]">{light}%</span>
        </div>
      </div>
    );
  }

  if (part.type === 'pir') {
    const motion = Boolean(state.motionDetected);
    return (
      <div className="relative" style={{ width: def.width, height: def.height }}>
        <svg width={def.width} height={def.height} viewBox="0 0 82 90" style={{ overflow: 'visible' }}>
          {[24, 41, 58].map((x) => (
            <line key={x} x1={x} y1="68" x2={x} y2="86" stroke="#cbd5e1" strokeWidth="2.4" />
          ))}
          <rect x="8" y="8" width="66" height="62" rx="6" fill="#14532d" stroke="#22c55e" strokeWidth="1.5" />
          <circle
            cx="41"
            cy="39"
            r="24"
            fill={motion ? '#fef08a' : '#f1f5f9'}
            stroke={motion ? '#E03B16' : '#94a3b8'}
            strokeWidth="2"
            style={{
              filter: motion ? 'drop-shadow(0 0 14px rgba(224,59,22,0.85))' : undefined,
              transition: 'all 120ms ease',
            }}
          />
          <polygon points="41,17 59,39 41,61 23,39" fill="none" stroke="#94a3b8" strokeWidth="0.9" opacity="0.6" />
          <circle cx="41" cy="39" r="10" fill="none" stroke="#94a3b8" strokeWidth="0.9" opacity="0.6" />
        </svg>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onInputChange?.({ motionDetected: !motion });
          }}
          className="absolute -top-7 left-1/2 -translate-x-1/2 rounded px-2 py-0.5 text-[9px] font-mono-code font-bold whitespace-nowrap transition-transform active:scale-95"
          style={{
            backgroundColor: motion ? '#E03B16' : '#161616',
            color: '#FFFCFC',
            border: `1px solid ${motion ? '#E03B16' : '#3a3a3a'}`,
          }}
        >
          {motion ? 'MOTION ON' : 'Trigger PIR'}
        </button>
      </div>
    );
  }

  if (part.type === 'resistor') {
    const ohms = Number(part.attrs?.value ?? 220);
    const [b1, b2, b3, b4] = getResistorColorBands(ohms);
    return (
      <svg width={def.width} height={def.height} viewBox="0 0 96 36" style={{ overflow: 'visible' }}>
        <line x1="6" y1="18" x2="90" y2="18" stroke="#cbd5e1" strokeWidth="2.8" strokeLinecap="round" />
        {/* Axial ceramic body */}
        <path
          d="M22 10 Q28 7 34 10 L62 10 Q68 7 74 10 L74 26 Q68 29 62 26 L34 26 Q28 29 22 26 Z"
          fill="#e2c697"
          stroke="#b3925d"
          strokeWidth="1.2"
        />
        <rect x="30" y="9.5" width="5" height="17" fill={b1} />
        <rect x="40" y="10.2" width="5" height="15.6" fill={b2} />
        <rect x="50" y="10.2" width="5" height="15.6" fill={b3} />
        <rect x="63" y="9.5" width="4.5" height="17" fill={b4} />
        <text x="48" y="34" textAnchor="middle" fill="#a8a8a8" fontSize="7.5" fontFamily="monospace">
          {formatOhms(ohms)}
        </text>
      </svg>
    );
  }

  if (part.type === 'breadboard') {
    const startX = 24;
    const pitch = 14;
    return (
      <svg width={def.width} height={def.height} viewBox="0 0 174 214" style={{ overflow: 'visible' }}>
        <rect x="2" y="2" width="170" height="210" rx="6" fill="#f1f1ed" stroke="#b8b8b0" strokeWidth="2" />
        {/* Rail stripes */}
        <line x1="16" y1="10" x2="158" y2="10" stroke="#E03B16" strokeWidth="1.5" />
        <line x1="16" y1="34" x2="158" y2="34" stroke="#2563eb" strokeWidth="1.5" />
        <line x1="16" y1="180" x2="158" y2="180" stroke="#E03B16" strokeWidth="1.5" />
        <line x1="16" y1="204" x2="158" y2="204" stroke="#2563eb" strokeWidth="1.5" />
        {/* Center trench */}
        <rect x="10" y="104" width="154" height="8" rx="2" fill="#d8d8d0" />
        {/* Holes */}
        {Array.from({ length: 10 }).map((_, col) => {
          const cx = startX + col * pitch;
          return (
            <React.Fragment key={col}>
              <rect x={cx - 2.5} y={13.5} width="5" height="5" rx="0.8" fill="#27272a" />
              <rect x={cx - 2.5} y={25.5} width="5" height="5" rx="0.8" fill="#27272a" />
              {[48, 60, 72, 84, 96, 120, 132, 144, 156, 168].map((cy) => (
                <rect key={cy} x={cx - 2.5} y={cy - 2.5} width="5" height="5" rx="0.8" fill="#27272a" />
              ))}
              <rect x={cx - 2.5} y={183.5} width="5" height="5" rx="0.8" fill="#27272a" />
              <rect x={cx - 2.5} y={195.5} width="5" height="5" rx="0.8" fill="#27272a" />
            </React.Fragment>
          );
        })}
      </svg>
    );
  }

  return null;
};
