'use client';

import type { Catalog, ExpertContribution } from '@/types/skillvaani';
import { Icon } from './Icon';

const FLOW_STEPS = [
  {
    step: '01',
    title: 'Select Trade & Machine',
    desc: 'Pick your niche (AC, Electrical, Tailoring, Plumbing) and enter the brand, model, or year.',
    icon: 'handyman',
  },
  {
    step: '02',
    title: 'Dual-LLM + Bulbul Voice',
    desc: 'Research LLM + Sarvam 105B create a regional-language audio lesson keeping technical terms intact.',
    icon: 'headphones',
  },
  {
    step: '03',
    title: 'Ask Follow-up Doubts',
    desc: 'Speak your question via Saaras STT. The mentor remembers your machine and answers by voice.',
    icon: 'mic',
  },
  {
    step: '04',
    title: 'Expert Field Wisdom',
    desc: 'Senior technicians record practical tips, earn reward points, and enrich future lessons.',
    icon: 'groups',
  },
];

const DEMO_SCENARIOS = [
  {
    niche: 'AC Repair',
    title: '15-Year-Old Godrej Split AC',
    detail: 'R22 refrigerant pressure, flare-nut oil leaks & evaporator checks',
    icon: 'ac_unit',
  },
  {
    niche: 'Electrical Work',
    title: 'MCB Tripping Under Load',
    detail: 'Thermal overload vs short circuit diagnosis with clamp meter',
    icon: 'bolt',
  },
  {
    niche: 'Tailoring',
    title: 'Lockstitch Thread Bunching',
    detail: 'Upper tension disc & bobbin case spring adjustment',
    icon: 'checkroom',
  },
];

export function HomeShowcaseView({
  catalog,
  communityCount,
  selectedLanguageLabel,
  onGetStarted,
  onTryDemo,
  onExploreCourses,
}: {
  catalog: Catalog;
  communityCount: number;
  selectedLanguageLabel: string;
  onGetStarted: () => void;
  onTryDemo: () => void;
  onExploreCourses: () => void;
}) {
  return (
    <div className="min-h-screen bg-light-surface">
      {/* Top Navigation Bar */}
      <header className="border-b border-light-outline-variant bg-light-surface-container-lowest/80 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <Icon name="record_voice_over" className="text-[20px]" fill />
            </div>
            <div>
              <span className="font-title text-[18px] font-bold text-light-primary block leading-none">
                SkillVaani
              </span>
              <span className="font-label text-[11px] text-light-on-surface-variant">
                Learn a Skill, Not a Language
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExploreCourses}
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-[13px] font-semibold hover:bg-primary-soft"
            >
              Starter Courses
            </button>
            <button
              type="button"
              onClick={onGetStarted}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full bg-light-primary text-light-on-primary font-label text-[13px] font-bold hover:bg-light-primary-container"
            >
              <span>Get Started</span>
              <Icon name="arrow_forward" className="text-[16px]" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 md:px-6 py-8 md:py-12 flex flex-col gap-12">
        {/* Hero Showcase */}
        <section className="ivory-blockprint border border-light-outline-variant rounded-[28px] p-6 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-sm">
          <div className="lg:col-span-7 flex flex-col gap-4">
            <span className="self-start inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-saffron-soft text-light-on-secondary-container border border-light-outline-variant font-label text-[12px] font-bold">
              <Icon name="verified" className="text-[15px]" fill />
              Powered by Sarvam Bulbul · Saaras · Token Factory
            </span>

            <h1 className="font-headline text-[34px] md:text-[46px] leading-[1.12] font-bold text-light-on-surface">
              Voice-first vocational training for every Indian technician.
            </h1>

            <p className="font-body text-[15px] md:text-[16px] text-light-on-surface-variant leading-relaxed max-w-2xl">
              No heavy English manuals. Pick your trade and exact machine, and SkillVaani
              researches technical knowledge and speaks a clear, step-by-step lesson in{' '}
              <strong className="text-light-primary">{selectedLanguageLabel}</strong> or any of{' '}
              {catalog.languages.length} Indian languages — keeping real technical terms intact.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={onGetStarted}
                className="inline-flex items-center justify-center gap-2 min-h-[54px] px-7 rounded-2xl bg-light-primary text-light-on-primary hover:bg-light-primary-container active:scale-95 transition-all font-label text-[15px] font-bold"
              >
                <Icon name="play_circle" className="text-[22px]" fill />
                <span>Get Started</span>
              </button>
              <button
                type="button"
                onClick={onTryDemo}
                className="inline-flex items-center justify-center gap-2 min-h-[54px] px-6 rounded-2xl bg-saffron-soft text-light-on-secondary-container border border-light-secondary-container hover:opacity-95 font-label text-[15px] font-bold"
              >
                <Icon name="auto_awesome" className="text-[20px]" fill />
                <span>Try Godrej AC Demo</span>
              </button>
            </div>
          </div>

          {/* Right-side Showcase Summary Card */}
          <div className="lg:col-span-5 bg-light-primary-container text-light-on-primary-container rounded-3xl p-6 flex flex-col gap-4 shadow-md">
            <div className="flex items-center justify-between">
              <span className="font-label text-[12px] uppercase tracking-wide text-saffron-soft font-bold">
                Live Platform Capabilities
              </span>
              <Icon name="graphic_eq" className="text-[22px] text-light-secondary-container" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-light-primary rounded-2xl p-3.5 border border-white/10">
                <span className="font-mono text-[22px] font-bold block text-light-secondary-container">
                  {catalog.languages.length}
                </span>
                <span className="font-label text-[12px] text-light-on-primary/90">
                  Indian Languages (Bulbul v4-flash)
                </span>
              </div>
              <div className="bg-light-primary rounded-2xl p-3.5 border border-white/10">
                <span className="font-mono text-[22px] font-bold block text-light-secondary-container">
                  Dual-LLM
                </span>
                <span className="font-label text-[12px] text-light-on-primary/90">
                  Research + Sarvam 105B Content
                </span>
              </div>
              <div className="bg-light-primary rounded-2xl p-3.5 border border-white/10">
                <span className="font-mono text-[22px] font-bold block text-light-secondary-container">
                  {catalog.courses.length} Courses
                </span>
                <span className="font-label text-[12px] text-light-on-primary/90">
                  Curated Starter Tracks
                </span>
              </div>
              <div className="bg-light-primary rounded-2xl p-3.5 border border-white/10">
                <span className="font-mono text-[22px] font-bold block text-light-secondary-container">
                  {communityCount}+ Tips
                </span>
                <span className="font-label text-[12px] text-light-on-primary/90">
                  Verified Field Wisdom
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* How the Core Flow Works */}
        <section className="flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
            <div>
              <span className="font-label text-[12px] font-bold uppercase tracking-wide text-light-secondary">
                Core Application Flow
              </span>
              <h2 className="font-headline text-[26px] md:text-[30px] font-bold text-light-on-surface">
                From Equipment Problem to Regional Voice Lesson
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {FLOW_STEPS.map((item) => (
              <article
                key={item.step}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-3xl p-5 flex flex-col gap-3 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-2xl bg-primary-soft text-light-primary flex items-center justify-center">
                    <Icon name={item.icon} className="text-[22px]" fill />
                  </div>
                  <span className="font-mono text-[13px] font-bold text-light-secondary">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="font-title text-[16px] font-bold text-light-on-surface">
                  {item.title}
                </h3>
                <p className="font-body text-[13px] text-light-on-surface-variant leading-relaxed">
                  {item.desc}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Demo Scenarios */}
        <section className="flex flex-col gap-5">
          <div>
            <span className="font-label text-[12px] font-bold uppercase tracking-wide text-light-secondary">
              Real-World Examples
            </span>
            <h2 className="font-headline text-[26px] md:text-[30px] font-bold text-light-on-surface">
              What Technicians Learn on SkillVaani
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {DEMO_SCENARIOS.map((sc) => (
              <button
                key={sc.title}
                type="button"
                onClick={onTryDemo}
                className="bg-light-surface-container-lowest border border-light-outline-variant hover:border-light-primary rounded-3xl p-5 flex flex-col gap-3 text-left transition-colors shadow-sm"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-saffron-soft text-light-secondary flex items-center justify-center shrink-0">
                    <Icon name={sc.icon} className="text-[20px]" fill />
                  </div>
                  <span className="font-label text-[12px] font-bold text-light-secondary uppercase">
                    {sc.niche}
                  </span>
                </div>
                <h3 className="font-title text-[16px] font-bold text-light-on-surface">
                  {sc.title}
                </h3>
                <p className="font-body text-[13px] text-light-on-surface-variant">{sc.detail}</p>
              </button>
            ))}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="bg-primary-soft border border-light-primary/25 rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h2 className="font-headline text-[24px] font-bold text-light-on-surface">
              Ready to try SkillVaani?
            </h2>
            <p className="font-body text-[14px] text-light-on-surface-variant mt-1">
              Choose your preferred regional language and generate your first voice lesson in seconds.
            </p>
          </div>
          <button
            type="button"
            onClick={onGetStarted}
            className="inline-flex items-center justify-center gap-2 min-h-[52px] px-7 rounded-2xl bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-[15px] font-bold shrink-0"
          >
            <span>Get Started Now</span>
            <Icon name="arrow_forward" className="text-[20px]" />
          </button>
        </section>
      </main>
    </div>
  );
}
