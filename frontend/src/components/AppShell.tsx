'use client';

import type { ScreenId } from '@/types/skillvaani';
import { BottomNav } from './BottomNav';
import { Icon } from './Icon';

const SIDEBAR_ITEMS: Array<{
  key: ScreenId;
  label: string;
  sublabel?: string;
  icon: string;
}> = [
  { key: 'dashboard', label: 'Home & Courses', icon: 'home' },
  { key: 'create', label: '1. Create AI Lesson', sublabel: 'Trade · Equipment · Problem', icon: 'auto_awesome' },
  { key: 'lesson', label: '2. Listen to Lesson', sublabel: 'Sarvam Bulbul Audio', icon: 'headphones' },
  { key: 'ask', label: '3. Ask Doubt', sublabel: 'Voice or Text Follow-up', icon: 'mic' },
  { key: 'quiz', label: '4. Quick Quiz', sublabel: 'Test Your Understanding', icon: 'quiz' },
  { key: 'community', label: 'Expert Knowledge', sublabel: 'Field Tips & Rewards', icon: 'groups' },
];

export function AppShell({
  active,
  languageLabel,
  hasAudio,
  playing,
  audioLabel,
  onNavigate,
  onToggleGlobalAudio,
  onStopAudio,
  children,
}: {
  active: ScreenId;
  languageLabel: string;
  hasAudio: boolean;
  playing: boolean;
  audioLabel: string;
  onNavigate: (screen: ScreenId) => void;
  onToggleGlobalAudio: () => void;
  onStopAudio: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-light-surface">
      {/* Desktop Top/Side Shell + Mobile Full-Width Shell */}
      <div className="max-w-6xl mx-auto md:px-6 md:py-6 md:flex md:gap-6">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex md:w-72 md:shrink-0 md:flex-col md:gap-4 md:sticky md:top-6 md:self-start">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-3xl p-4 flex flex-col gap-4 shadow-sm">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex items-center justify-between gap-2 text-left hover:opacity-85"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                  <Icon name="record_voice_over" className="text-[20px]" fill />
                </div>
                <div>
                  <span className="font-title text-[18px] font-bold text-light-primary block leading-none">
                    SkillVaani
                  </span>
                  <span className="font-label text-[11px] text-light-on-surface-variant">
                    Overview &amp; Demo
                  </span>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('onboarding')}
              className="w-full inline-flex items-center justify-between px-3 py-2 rounded-xl bg-light-surface-container-low border border-light-outline-variant text-light-on-surface hover:bg-primary-soft transition-colors"
            >
              <span className="inline-flex items-center gap-2 font-label text-[13px] font-semibold">
                <Icon name="translate" className="text-[16px] text-light-primary" />
                Language: {languageLabel}
              </span>
              <span className="font-label text-[11px] text-light-primary font-semibold">
                Change
              </span>
            </button>

            <nav aria-label="Desktop navigation" className="flex flex-col gap-1">
              {SIDEBAR_ITEMS.map((item) => {
                const isActive = active === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onNavigate(item.key)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-left transition-colors ${
                      isActive
                        ? 'bg-primary-soft text-light-primary border border-light-primary/30'
                        : 'text-light-on-surface hover:bg-light-surface-container-low'
                    }`}
                  >
                    <Icon name={item.icon} className="text-[20px] shrink-0" fill={isActive} />
                    <div className="min-w-0">
                      <span className="font-label text-[13px] font-bold block truncate">
                        {item.label}
                      </span>
                      {item.sublabel && (
                        <span className="font-body text-[11px] text-light-on-surface-variant block truncate">
                          {item.sublabel}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="ivory-blockprint border border-light-outline-variant rounded-3xl p-4 text-left">
            <span className="font-label text-[11px] font-bold uppercase tracking-wide text-light-secondary block">
              Simple 3-Step Flow
            </span>
            <p className="font-body text-[12px] text-light-on-surface-variant mt-1 leading-relaxed">
              1. Pick your trade &amp; machine
              <br />
              2. Listen to your voice lesson
              <br />
              3. Ask follow-up doubts by voice
            </p>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 min-w-0 pb-28 md:pb-24">
          <div className="md:bg-light-surface-container-lowest md:border md:border-light-outline-variant md:rounded-3xl md:p-6 md:shadow-sm">
            {children}
          </div>
        </div>
      </div>

      {/* Global Floating Audio Play/Pause Bar */}
      {hasAudio && (
        <div
          role="region"
          aria-label="Audio playback controls"
          className="fixed bottom-[76px] md:bottom-5 left-1/2 -translate-x-1/2 md:left-auto md:right-6 md:translate-x-0 w-[calc(100%-24px)] max-w-[390px] md:w-80 bg-light-primary text-light-on-primary rounded-2xl px-3.5 py-2.5 shadow-lg border border-light-outline-variant flex items-center justify-between gap-2 z-30"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Icon name="graphic_eq" className="text-[20px] text-light-secondary-container shrink-0" />
            <span className="font-label text-[12px] font-semibold truncate">
              {playing ? `Playing: ${audioLabel}` : `Paused: ${audioLabel}`}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleGlobalAudio}
              aria-label={playing ? 'Pause audio' : 'Resume audio'}
              className="w-9 h-9 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center"
            >
              <Icon name={playing ? 'pause' : 'play_arrow'} className="text-[20px]" fill />
            </button>
            <button
              type="button"
              onClick={onStopAudio}
              aria-label="Stop audio"
              className="w-9 h-9 rounded-full bg-light-primary-container text-light-on-primary flex items-center justify-center"
            >
              <Icon name="stop" className="text-[18px]" fill />
            </button>
          </div>
        </div>
      )}

      {/* Mobile Bottom Nav Only */}
      <div className="md:hidden">
        <BottomNav active={active} onNavigate={onNavigate} />
      </div>
    </div>
  );
}
