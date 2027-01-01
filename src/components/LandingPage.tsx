import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  GraduationCap,
  Mail,
  MapPin,
  Moon,
  Phone,
  Play,
  Sun,
  Zap,
} from 'lucide-react';
import { STARTER_TEMPLATES } from '../data/templates';
import { getPinAbsolutePos } from '../data/components';
import { PartRuntimeState, ThemeMode } from '../types/simulator';
import { PartVisual } from './PartVisual';

interface LandingPageProps {
  onLaunchSimulator: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

type TrafficPhase = 'red' | 'yellow' | 'green';

const PHASE_SEQUENCE: TrafficPhase[] = ['red', 'yellow', 'green'];

const PHASE_META: Record<
  TrafficPhase,
  { label: string; pin: string; color: string; status: string }
> = {
  red: { label: 'RED', pin: 'D13 HIGH', color: '#E03B16', status: 'STOP' },
  yellow: { label: 'YELLOW', pin: 'D12 HIGH', color: '#FACC15', status: 'READY' },
  green: { label: 'GREEN', pin: 'D11 HIGH', color: '#22C55E', status: 'GO' },
};

function buildPreviewWirePath(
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

const UNDER_THE_HOOD = [
  {
    num: '01',
    title: 'Real-Time Code Execution',
    description:
      'A custom browser-based C++ Arduino engine runs pinMode, digitalWrite, analogWrite PWM, Servo sweeps, LCD drivers, and Serial communication at 60 frames per second.',
  },
  {
    num: '02',
    title: 'Interactive Virtual Lab',
    description:
      'Drag components onto the workspace, wire pin-to-pin with color-coded jumpers, inspect live pinout voltages on hover, and hear real synthesized buzzer tones.',
  },
  {
    num: '03',
    title: 'Built for Access',
    description:
      'Zero installations, zero accounts, and zero paywalls. Circuits save locally in your browser and adapt seamlessly from desktop monitors to mobile phone screens.',
  },
];

const ACHIEVEMENTS = [
  {
    metric: 'DSAT 1480',
    label: 'Math 780 • English 700',
    detail: '99th Percentile',
  },
  {
    metric: '528 / 600',
    label: 'National University Exam',
    detail: 'Top 0.5% of 560,000+ Tested',
  },
  {
    metric: 'Top 0.1%',
    label: 'INSA Drone & Programming',
    detail: 'Selected from 17,000+ Applicants',
  },
  {
    metric: '4.0 / 4.0',
    label: 'Cumulative GPA',
    detail: 'ODA Special Boarding School',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onLaunchSimulator,
  theme,
  onToggleTheme,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const previewWrapRef = useRef<HTMLDivElement>(null);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [autoCycle, setAutoCycle] = useState(true);
  const [previewScale, setPreviewScale] = useState(0.86);
  const [photoError, setPhotoError] = useState(false);

  const trafficTemplate = useMemo(
    () => STARTER_TEMPLATES.find((t) => t.id === 'traffic-light') ?? STARTER_TEMPLATES[0],
    []
  );

  // Live Traffic Light cycle on the hero preview board
  useEffect(() => {
    if (!autoCycle) return;
    const timer = window.setInterval(() => {
      setPhaseIdx((prev) => (prev + 1) % PHASE_SEQUENCE.length);
    }, 1450);
    return () => window.clearInterval(timer);
  }, [autoCycle]);

  // Measure hero circuit preview container so the real ArduinoUno + LEDs scale crisply on any screen
  useEffect(() => {
    const el = previewWrapRef.current;
    if (!el) return;
    const updateScale = () => {
      const w = el.clientWidth;
      if (w > 0) {
        // Circuit bounding box spans ~520px width (parts at x=40..520)
        setPreviewScale(Math.min(1, Math.max(0.48, (w - 24) / 510)));
      }
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const currentPhase = PHASE_SEQUENCE[phaseIdx];
  const phaseInfo = PHASE_META[currentPhase];

  const previewWires = useMemo(() => {
    const parts = trafficTemplate.diagram.parts;
    return trafficTemplate.diagram.connections
      .map((conn, idx) => {
        const [fromPartId, fromPinId] = conn.from.split(':');
        const [toPartId, toPinId] = conn.to.split(':');
        const pFrom = parts.find((p) => p.id === fromPartId);
        const pTo = parts.find((p) => p.id === toPartId);
        if (!pFrom || !pTo) return null;
        const a = getPinAbsolutePos(pFrom, fromPinId);
        const b = getPinAbsolutePos(pTo, toPinId);
        if (!a || !b) return null;
        return {
          id: conn.id,
          color: conn.color,
          d: buildPreviewWirePath(a, b, idx),
        };
      })
      .filter((w): w is { id: string; color: string; d: string } => Boolean(w));
  }, [trafficTemplate]);

  const scrollToSection = (id: string) => {
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      ref={scrollContainerRef}
      className="h-[100dvh] w-full overflow-y-auto overflow-x-hidden scroll-smooth"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Subtle architectural background dot grid */}
      <div
        className="min-h-full flex flex-col"
        style={{
          backgroundImage: 'radial-gradient(var(--bg-grid-dot) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      >
        {/* Minimal 3-Zone Sticky Top Navigation Bar */}
        <header
          className="sticky top-0 z-40 h-15 border-b backdrop-blur-md"
          style={{
            backgroundColor:
              theme === 'dark' ? 'rgba(5, 5, 5, 0.86)' : 'rgba(241, 243, 245, 0.88)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 md:px-8 flex items-center justify-between gap-3">
            {/* Zone 1: VoltUno Brand */}
            <button
              type="button"
              onClick={() => scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex items-center gap-2.5 shrink-0 whitespace-nowrap text-left focus:outline-none"
              aria-label="VoltUno home"
            >
              <span
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--accent-lime)', color: 'var(--accent-lime-ink)' }}
              >
                <Zap className="w-4 h-4 fill-current" strokeWidth={2.2} />
              </span>
              <span className="font-bold tracking-tight text-[20px] leading-none">
                Volt<span style={{ color: 'var(--accent-lime)' }}>Uno</span>
              </span>
            </button>

            {/* Zone 2: Clean Text Navigation Links */}
            <nav className="hidden md:flex items-center gap-7" aria-label="Landing sections">
              <button
                type="button"
                onClick={() => scrollToSection('story')}
                className="text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors hover:opacity-100"
                style={{ color: 'var(--text-secondary)' }}
              >
                The Story
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('builder')}
                className="text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors hover:opacity-100"
                style={{ color: 'var(--text-secondary)' }}
              >
                The Builder
              </button>
            </nav>

            {/* Zone 3: Theme Toggle + Primary Simulator CTA */}
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                className="btn-ghost-tactile h-10 w-10 rounded-full flex items-center justify-center border hover:bg-[var(--bg-hover)] shrink-0"
                style={{
                  backgroundColor: 'var(--bg-panel)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={onLaunchSimulator}
                className="btn-lime h-10 px-4 sm:px-5 rounded-full flex items-center gap-1.5 text-[13.5px] font-bold tracking-tight whitespace-nowrap shrink-0"
              >
                <span>Launch Simulator</span>
                <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={2.4} />
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1">
          {/* SECTION 1: HERO SPLIT */}
          <section className="max-w-6xl mx-auto px-4 sm:px-6 md:px-8 pt-10 pb-14 md:pt-16 md:pb-22">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left Copy Column */}
              <div className="lg:col-span-6 space-y-6">
                <p
                  className="font-mono-code text-[11.5px] sm:text-[12px] font-semibold tracking-[0.12em] uppercase"
                  style={{ color: 'var(--accent-lime)' }}
                >
                  PASSION PROJECT • COMPUTER ENGINEERING &amp; ROBOTICS
                </p>

                <h1
                  className="font-extrabold tracking-tight"
                  style={{
                    fontSize: 'clamp(2.2rem, 4.1vw, 3.6rem)',
                    lineHeight: 1.07,
                    textWrap: 'balance',
                  }}
                >
                  Hardware Engineering Shouldn&apos;t Require a Lab.
                </h1>

                <p
                  className="text-[16px] sm:text-[17.5px] leading-relaxed max-w-xl"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  VoltUno is a free, zero-login Arduino Uno circuit simulator built from scratch so
                  any student—anywhere—can write C++ code, wire components, and bring electronics to
                  life right in their browser.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={onLaunchSimulator}
                    className="btn-lime h-12 px-6 rounded-full flex items-center gap-2 text-[15px] font-bold tracking-tight whitespace-nowrap"
                  >
                    <Play className="w-4 h-4 fill-current shrink-0" />
                    <span>Click to Simulate</span>
                    <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={2.4} />
                  </button>

                  <button
                    type="button"
                    onClick={() => scrollToSection('story')}
                    className="btn-ghost-tactile h-12 px-6 rounded-full border flex items-center justify-center text-[14.5px] font-semibold whitespace-nowrap hover:bg-[var(--bg-hover)]"
                    style={{
                      backgroundColor: 'var(--bg-panel)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    Read Why I Built This
                  </button>
                </div>
              </div>

              {/* Right Visual Column: Live Interactive Traffic Light Preview */}
              <div className="lg:col-span-6">
                <div
                  className="rounded-2xl border overflow-hidden"
                  style={{
                    backgroundColor: 'var(--bg-panel)',
                    borderColor: 'var(--border-subtle)',
                    boxShadow: 'var(--shadow-float)',
                  }}
                >
                  {/* Preview Header */}
                  <div
                    className="px-4 sm:px-5 py-3 border-b flex items-center justify-between gap-2"
                    style={{
                      backgroundColor: 'var(--bg-editor)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <span
                      className="font-mono-code text-[12px] font-medium truncate"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Traffic Light Starter • D13 / D12 / D11
                    </span>
                    <span
                      className="font-mono-code text-[11.5px] font-semibold tabular-nums whitespace-nowrap shrink-0"
                      style={{ color: phaseInfo.color }}
                    >
                      {phaseInfo.pin} • {phaseInfo.status}
                    </span>
                  </div>

                  {/* Real Arduino Uno + Traffic Light Hardware Stage */}
                  <div
                    ref={previewWrapRef}
                    className="relative w-full overflow-hidden flex items-center justify-center px-3 py-5 sm:py-6"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      backgroundImage:
                        'radial-gradient(var(--bg-grid-dot) 1.15px, transparent 1.15px)',
                      backgroundSize: '18px 18px',
                      height: `${Math.round(310 * previewScale + 36)}px`,
                    }}
                  >
                    <div
                      className="relative shrink-0"
                      style={{
                        width: 500,
                        height: 300,
                        transform: `scale(${previewScale})`,
                        transformOrigin: 'center center',
                      }}
                    >
                      {/* Orthogonal Colored Wires */}
                      <svg
                        width={560}
                        height={380}
                        viewBox="0 0 560 380"
                        className="absolute inset-0 pointer-events-none"
                        style={{ overflow: 'visible', left: -28, top: -38 }}
                      >
                        {previewWires.map((w) => (
                          <path
                            key={w.id}
                            d={w.d}
                            fill="none"
                            stroke={w.color}
                            strokeWidth={3}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            opacity={0.92}
                          />
                        ))}
                      </svg>

                      {/* Real Parts Positioned Exactly Like Default Traffic Light */}
                      {trafficTemplate.diagram.parts.map((part) => {
                        let partState: PartRuntimeState = {};
                        if (part.id === 'ledR') {
                          partState = { brightness: currentPhase === 'red' ? 1 : 0 };
                        } else if (part.id === 'ledY') {
                          partState = { brightness: currentPhase === 'yellow' ? 1 : 0 };
                        } else if (part.id === 'ledG') {
                          partState = { brightness: currentPhase === 'green' ? 1 : 0 };
                        }

                        return (
                          <div
                            key={part.id}
                            className="absolute pointer-events-none"
                            style={{
                              left: part.left - 28,
                              top: part.top - 38,
                            }}
                          >
                            <PartVisual
                              part={part}
                              state={partState}
                              unoLeds={{
                                on: true,
                                l: currentPhase === 'red' ? 1 : 0,
                                tx: 0.2,
                                rx: 0,
                              }}
                              running
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Interactive Phase Selector + Direct Open Action */}
                  <div
                    className="px-4 sm:px-5 py-3 border-t flex flex-wrap items-center justify-between gap-2"
                    style={{
                      backgroundColor: 'var(--bg-editor)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center gap-1.5">
                      {PHASE_SEQUENCE.map((phase, idx) => {
                        const active = currentPhase === phase;
                        const meta = PHASE_META[phase];
                        return (
                          <button
                            key={phase}
                            type="button"
                            onClick={() => {
                              setAutoCycle(false);
                              setPhaseIdx(idx);
                            }}
                            className="h-8 px-3 rounded-lg text-[12px] font-mono-code font-semibold border transition-colors"
                            style={{
                              backgroundColor: active ? 'var(--bg-hover)' : 'transparent',
                              borderColor: active ? meta.color : 'var(--border-subtle)',
                              color: active ? meta.color : 'var(--text-secondary)',
                            }}
                          >
                            {meta.label}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={onLaunchSimulator}
                      className="text-[13px] font-semibold flex items-center gap-1 hover:underline"
                      style={{ color: 'var(--accent-lime)' }}
                    >
                      <span>Open this circuit</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 2: WHY I BUILT VOLTUNO (#story) */}
          <section
            id="story"
            className="scroll-mt-20 border-t"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-8 py-16 md:py-22">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
                {/* Left Narrative Column */}
                <div className="lg:col-span-7 space-y-5">
                  <p
                    className="font-mono-code text-[12px] font-semibold tracking-[0.12em] uppercase"
                    style={{ color: 'var(--accent-lime)' }}
                  >
                    THE MOTIVATION
                  </p>

                  <h2
                    className="font-bold tracking-tight"
                    style={{
                      fontSize: 'clamp(1.75rem, 3vw, 2.5rem)',
                      lineHeight: 1.15,
                      textWrap: 'balance',
                    }}
                  >
                    From Hardware Barriers to an Open Virtual Lab
                  </h2>

                  <div
                    className="space-y-4 text-[15.5px] sm:text-[16.5px] leading-[1.75]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <p>
                      My passion for Computer Engineering started with taking things apart to see how
                      electricity and logic work together. Yet as a student in Ethiopia exploring
                      electronics, microcontrollers, and robotics, I saw firsthand how difficult it
                      is for curious learners to get started—physical Arduino boards, sensors,
                      breadboards, and lab kits are expensive and often out of reach.
                    </p>
                    <p>
                      I built VoltUno to remove that barrier. Instead of waiting for a physical lab,
                      I wanted any student with a browser—on a laptop or even a phone—to write real
                      Arduino C++ code, wire circuits pin-by-pin, and watch their ideas come alive
                      instantly. Building this simulator from scratch pushed me to unite everything
                      I love about Computer Engineering: embedded systems logic, real-time
                      algorithms, and intuitive software design.
                    </p>
                    <p className="font-medium" style={{ color: 'var(--text-primary)' }}>
                      VoltUno isn&apos;t just a coding project—it&apos;s my belief that great
                      engineering should be accessible to everyone, regardless of where they live or
                      what hardware they can afford.
                    </p>
                  </div>
                </div>

                {/* Right Column: Editorial Numbered Architecture Highlights */}
                <div className="lg:col-span-5 flex flex-col justify-center">
                  <div
                    className="rounded-2xl border divide-y"
                    style={{
                      backgroundColor: 'var(--bg-panel)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div
                      className="px-5 py-3.5 font-mono-code text-[11.5px] font-semibold uppercase tracking-wider"
                      style={{
                        color: 'var(--text-muted)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      What&apos;s Under the Hood
                    </div>

                    {UNDER_THE_HOOD.map((item) => (
                      <div
                        key={item.num}
                        className="p-5 sm:p-6 flex items-start gap-4"
                        style={{ borderColor: 'var(--border-subtle)' }}
                      >
                        <span
                          className="font-mono-code text-[13px] font-bold tabular-nums pt-0.5 shrink-0"
                          style={{ color: 'var(--accent-lime)' }}
                        >
                          {item.num}
                        </span>
                        <div className="space-y-1.5">
                          <h3
                            className="text-[16px] font-bold tracking-tight"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {item.title}
                          </h3>
                          <p
                            className="text-[14px] leading-relaxed"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {item.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 3: ABOUT THE DEVELOPER (#builder) */}
          <section
            id="builder"
            className="scroll-mt-20 border-t"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-8 py-16 md:py-22">
              <div
                className="rounded-2xl border overflow-hidden"
                style={{
                  backgroundColor: 'var(--bg-panel)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                {/* Builder Identity & Bio */}
                <div className="p-6 sm:p-8 md:p-10">
                  <div className="flex flex-col md:flex-row items-center md:items-start gap-6 md:gap-9">
                    <div
                      className="group relative w-40 h-48 sm:w-44 sm:h-52 md:w-48 md:h-56 rounded-2xl overflow-hidden shrink-0 border transition-all duration-200 hover:border-[#CCFF00] hover:ring-2 hover:ring-[#CCFF00]/45 hover:shadow-[0_0_28px_rgba(204,255,0,0.22)]"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: 'var(--bg-editor)',
                      }}
                    >
                      {!photoError ? (
                        <img
                          src="https://res.cloudinary.com/z2zsqkap/image/upload/v1798816930/photo_2027-01-01_18-19-21_daiejr.jpg"
                          alt="Midaso Edasa Busho — Computer Engineering & Robotics Enthusiast"
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={() => setPhotoError(true)}
                          className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div
                          className="w-full h-full flex items-center justify-center font-mono-code text-[32px] font-extrabold"
                          style={{
                            backgroundColor: 'var(--accent-lime)',
                            color: 'var(--accent-lime-ink)',
                          }}
                        >
                          ME
                        </div>
                      )}
                    </div>

                    <div className="flex-1 space-y-4 text-center md:text-left">
                      <div className="space-y-1">
                        <p
                          className="font-mono-code text-[11.5px] font-semibold tracking-[0.12em] uppercase"
                          style={{ color: 'var(--accent-lime)' }}
                        >
                          ABOUT THE DEVELOPER
                        </p>
                        <h2 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight">
                          MIDASO EDASA BUSHO
                        </h2>
                        <p
                          className="text-[14.5px] font-medium"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          Computer Engineering &amp; Robotics Enthusiast • Builder of VoltUno
                        </p>
                      </div>

                      <p
                        className="text-[15.5px] sm:text-[16.5px] leading-[1.75] max-w-3xl mx-auto md:mx-0 text-left"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        I am a driven STEM student and aspiring Computer Engineer with hands-on
                        experience in electronics tinkering, algorithmic problem-solving, and practical
                        machine learning. Selected in the top 0.1% out of 17,000+ national applicants
                        for Ethiopia’s elite Information Network Security Agency (INSA) drone and
                        programming training, I thrive at the intersection of hardware and software.
                        My goal is to bridge low-cost hardware crafting with intelligent software
                        systems—building accessible tools that empower local communities and solve
                        real-world engineering challenges.
                      </p>
                    </div>
                  </div>
                </div>

                {/* 4 Achievement Stat Blocks (Hairline Divided Grid — No Nested Box Cards) */}
                <div
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t divide-y sm:divide-y-0 sm:divide-x"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-editor)',
                  }}
                >
                  {ACHIEVEMENTS.map((stat) => (
                    <div
                      key={stat.metric}
                      className="p-6 space-y-1.5"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <div
                        className="text-[22px] sm:text-[24px] font-extrabold tracking-tight tabular-nums"
                        style={{ color: 'var(--accent-lime)' }}
                      >
                        {stat.metric}
                      </div>
                      <div
                        className="text-[13.5px] font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {stat.label}
                      </div>
                      <div className="text-[12.5px]" style={{ color: 'var(--text-muted)' }}>
                        {stat.detail}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Academic Background */}
                <div
                  className="p-6 sm:p-8 md:px-10 border-t flex flex-col md:flex-row md:items-start gap-4 md:gap-8"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div className="flex items-center gap-2.5 md:w-56 shrink-0">
                    <GraduationCap
                      className="w-5 h-5 shrink-0"
                      style={{ color: 'var(--accent-lime)' }}
                    />
                    <span
                      className="font-mono-code text-[11.5px] font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Academic Background
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <h3
                      className="text-[15.5px] font-bold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Oromia Development Association Special Boarding School (ODA-SBS) • 2020 – 2024
                    </h3>
                    <p
                      className="text-[14.5px] leading-relaxed"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Natural Science &amp; STEM Stream (4.0/4.0 GPA). Selected into Ethiopia’s
                      premier specialized boarding school dedicated to top-tier talent in mathematics
                      and science.
                    </p>
                  </div>
                </div>

                {/* Clickable Contact Strip */}
                <div
                  className="px-6 sm:px-8 md:px-10 py-4 border-t flex flex-wrap items-center gap-x-6 gap-y-2"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-editor)',
                  }}
                >
                  <span
                    className="inline-flex items-center gap-2 min-h-[40px] text-[13.5px]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <MapPin className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-lime)' }} />
                    <span>Koye Feche, Addis Ababa, Ethiopia</span>
                  </span>

                  <a
                    href="tel:+251941926004"
                    className="inline-flex items-center gap-2 min-h-[40px] text-[13.5px] font-medium hover:underline"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <Phone className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-lime)' }} />
                    <span className="tabular-nums">+251 941 926 004</span>
                  </a>

                  <a
                    href="mailto:emidaso02@gmail.com"
                    className="inline-flex items-center gap-2 min-h-[40px] text-[13.5px] font-medium hover:underline"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <Mail className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-lime)' }} />
                    <span>emidaso02@gmail.com</span>
                  </a>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 4: FINAL CTA BANNER */}
          <section className="max-w-6xl mx-auto px-4 sm:px-6 md:px-8 pb-14 md:pb-20">
            <div
              className="rounded-2xl border p-7 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6"
              style={{
                backgroundColor: 'var(--bg-panel)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="space-y-2 max-w-xl">
                <h2 className="text-[22px] sm:text-[28px] font-extrabold tracking-tight">
                  Ready to test a circuit?
                </h2>
                <p className="text-[15px]" style={{ color: 'var(--text-secondary)' }}>
                  Open the VoltUno workspace with a pre-wired Traffic Light circuit, write C++ code,
                  or wire your own Arduino Uno build from scratch.
                </p>
              </div>

              <button
                type="button"
                onClick={onLaunchSimulator}
                className="btn-lime h-12 px-7 rounded-full flex items-center justify-center gap-2 text-[15px] font-bold tracking-tight whitespace-nowrap shrink-0"
              >
                <span>Launch VoltUno Simulator</span>
                <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={2.4} />
              </button>
            </div>
          </section>
        </main>

        {/* SECTION 5: QUIET FOOTER */}
        <footer
          className="border-t py-6 px-4 sm:px-6 md:px-8"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px]">
            <span style={{ color: 'var(--text-secondary)' }}>
              VoltUno • Built with passion by Midaso Edasa Busho
            </span>
            <button
              type="button"
              onClick={onLaunchSimulator}
              className="font-semibold hover:underline"
              style={{ color: 'var(--accent-lime)' }}
            >
              Open Simulator Workspace →
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
