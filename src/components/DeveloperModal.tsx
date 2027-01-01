import React from 'react';
import {
  Award,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';

interface DeveloperModalProps {
  open: boolean;
  onClose: () => void;
}

const STATS = [
  {
    value: 'DSAT 1480',
    detail: 'Math 780 • English 700 (99th Percentile)',
    icon: Sparkles,
    accent: 'var(--accent-lime)',
  },
  {
    value: '528 / 600 (Top 0.5%)',
    detail: 'National University Exam (560k+ Tested)',
    icon: Trophy,
    accent: 'var(--accent-lime)',
  },
  {
    value: 'Top 0.1% Selection',
    detail: 'Selected out of 17,000+ applicants (INSA)',
    icon: Award,
    accent: 'var(--accent-orange)',
  },
  {
    value: '4.0 / 4.0 GPA',
    detail: 'Oromia Dev. Assoc. Special Boarding School',
    icon: GraduationCap,
    accent: 'var(--accent-lime)',
  },
];

export const DeveloperModal: React.FC<DeveloperModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="About the Developer"
    >
      <div
        className="animate-modal-pop w-full max-w-2xl max-h-[90vh] rounded-2xl border flex flex-col overflow-hidden"
        style={{
          backgroundColor: '#111111',
          borderColor: '#262626',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(204, 255, 0, 0.14)',
          color: '#FFFCFC',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent Strip */}
        <div
          className="h-[3px] w-full shrink-0"
          style={{
            background: 'linear-gradient(90deg, #CCFF00 0%, #CCFF00 62%, #E03B16 100%)',
          }}
        />

        {/* Header */}
        <div
          className="px-6 pt-6 pb-5 border-b flex items-start justify-between gap-4 shrink-0"
          style={{ backgroundColor: '#050505', borderColor: '#262626' }}
        >
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border mb-3" style={{ borderColor: '#262626', backgroundColor: '#111111' }}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: '#CCFF00' }} />
              <span className="font-mono-code text-[10px] uppercase tracking-[0.14em]" style={{ color: '#a8a8a8' }}>
                VoltUno Creator Profile
              </span>
            </div>
            <h2 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight leading-tight" style={{ color: '#FFFCFC' }}>
              MIDASO EDASA BUSHO
            </h2>
            <p className="font-mono-code text-[11px] sm:text-[11.5px] font-semibold uppercase tracking-[0.16em] mt-1.5" style={{ color: '#CCFF00' }}>
              COMPUTER ENGINEERING &amp; ROBOTICS ENTHUSIAST
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close developer profile"
            className="w-8 h-8 rounded-full border flex items-center justify-center shrink-0 transition-all hover:scale-105 hover:border-[#CCFF00]"
            style={{
              backgroundColor: '#161616',
              borderColor: '#262626',
              color: '#FFFCFC',
            }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5" style={{ backgroundColor: '#111111' }}>
          {/* 2x2 Highlight Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {STATS.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.value}
                  className="rounded-xl border p-4 transition-colors hover:border-[#3f3f46]"
                  style={{ backgroundColor: '#050505', borderColor: '#262626' }}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[16px] font-extrabold tracking-tight" style={{ color: '#FFFCFC' }}>
                      {stat.value}
                    </span>
                    <div
                      className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor:
                          stat.accent === 'var(--accent-orange)'
                            ? 'rgba(224, 59, 22, 0.16)'
                            : 'rgba(204, 255, 0, 0.12)',
                        color: stat.accent,
                      }}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <p className="text-[11.5px] leading-snug" style={{ color: '#a8a8a8' }}>
                    {stat.detail}
                  </p>
                </div>
              );
            })}
          </div>

          {/* About / Bio Section */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-1 h-3.5 rounded-full" style={{ backgroundColor: '#CCFF00' }} />
              <h3 className="font-mono-code text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: '#FFFCFC' }}>
                About
              </h3>
            </div>
            <p
              className="text-[13px] leading-[1.68] rounded-xl border p-4"
              style={{ backgroundColor: '#161616', borderColor: '#262626', color: '#e5e5e5' }}
            >
              Driven STEM student and Computer Engineering enthusiast with hands-on experience in electronics
              tinkering, algorithms, and practical machine learning. Selected among 17,000+ national applicants
              for elite Information Network Security Agency (INSA) drone and programming training; deeply
              motivated to bridge low-cost hardware crafting with intelligent software to empower local
              communities and solve real-world problems.
            </p>
          </div>

          {/* Academic Background */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-1 h-3.5 rounded-full" style={{ backgroundColor: '#E03B16' }} />
              <h3 className="font-mono-code text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: '#FFFCFC' }}>
                Academic Background
              </h3>
            </div>
            <div
              className="rounded-xl border p-4 space-y-2.5"
              style={{ backgroundColor: '#161616', borderColor: '#262626' }}
            >
              <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
                <h4 className="text-[14px] font-bold" style={{ color: '#FFFCFC' }}>
                  Oromia Development Association Special Boarding School (ODA-SBS)
                </h4>
                <span className="font-mono-code text-[11px] font-semibold shrink-0" style={{ color: '#CCFF00' }}>
                  2020 – 2024
                </span>
              </div>
              <p className="text-[12px] italic" style={{ color: '#a8a8a8' }}>
                High School Diploma • Natural Science &amp; STEM Stream • Cumulative GPA: 4.0 / 4.0
              </p>
              <ul className="space-y-1.5 text-[12.5px] leading-relaxed pt-1" style={{ color: '#d4d4d8' }}>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full mt-2 shrink-0" style={{ backgroundColor: '#CCFF00' }} />
                  <span>
                    Selected into Ethiopia&rsquo;s premier specialized boarding school dedicated to nurturing
                    top-tier talent in mathematics and science.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full mt-2 shrink-0" style={{ backgroundColor: '#CCFF00' }} />
                  <span>
                    Ranked in the top 0.5% nationwide on the Ethiopian University Entrance Exam, achieving
                    528/600 among 560,000+ candidates.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Contact Footer Bar */}
        <footer
          className="px-6 py-3.5 border-t flex flex-wrap items-center justify-between gap-3 text-[12px] shrink-0"
          style={{ backgroundColor: '#050505', borderColor: '#262626' }}
        >
          <div className="flex items-center gap-1.5" style={{ color: '#a8a8a8' }}>
            <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: '#E03B16' }} />
            <span>Koye Feche, Addis Ababa, Ethiopia</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <a
              href="tel:+251941926004"
              className="flex items-center gap-1.5 font-mono-code text-[11.5px] transition-colors hover:text-[#CCFF00]"
              style={{ color: '#FFFCFC' }}
            >
              <Phone className="w-3.5 h-3.5 shrink-0" style={{ color: '#CCFF00' }} />
              <span>+251 941 926 004</span>
            </a>
            <a
              href="mailto:emidaso02@gmail.com"
              className="flex items-center gap-1.5 font-mono-code text-[11.5px] transition-colors hover:text-[#CCFF00]"
              style={{ color: '#FFFCFC' }}
            >
              <Mail className="w-3.5 h-3.5 shrink-0" style={{ color: '#CCFF00' }} />
              <span>emidaso02@gmail.com</span>
            </a>
          </div>
        </footer>
      </div>
    </div>
  );
};
