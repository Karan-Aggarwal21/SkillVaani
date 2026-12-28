'use client';

import { t } from '@/lib/i18n';
import type { Catalog, CourseSummary, LearnerProgress } from '@/types/skillvaani';
import { Icon } from './Icon';

export function OnboardingView({
  catalog,
  progress,
  onPickLanguage,
  onStartDashboard,
  onStartCreate,
}: {
  catalog: Catalog;
  progress: LearnerProgress;
  selectedCourse: CourseSummary;
  onPickLanguage: (code: string) => void;
  onPickCourse: (courseId: string) => void;
  onStartDashboard: () => void;
  onStartCreate: () => void;
}) {
  const langCode = progress.languageCode;

  return (
    <div className="min-h-screen md:min-h-0 max-w-4xl mx-auto flex flex-col justify-between px-4 py-6 md:px-6 md:py-8 gap-6">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-11 h-11 rounded-2xl bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
            <Icon name="record_voice_over" className="text-[22px]" fill />
          </div>
          <div>
            <span className="font-title text-[20px] font-bold text-light-primary block leading-none">
              SkillVaani
            </span>
            <span className="font-label text-[12px] text-light-on-surface-variant">
              {t(langCode, 'tagline')}
            </span>
          </div>
        </div>
      </header>

      <main className="flex flex-col gap-6 flex-1">
        <section className="ivory-blockprint border border-light-outline-variant rounded-3xl p-5 md:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <span className="font-label text-[12px] font-bold uppercase tracking-wide text-light-secondary">
              SkillVaani
            </span>
            <h1 className="font-headline text-[28px] md:text-[34px] leading-tight font-bold text-light-on-surface mt-1">
              {t(langCode, 'welcomeTitle')}
            </h1>
            <p className="font-body text-[14px] text-light-on-surface-variant mt-1.5 max-w-xl">
              {t(langCode, 'welcomeSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onStartCreate}
            className="inline-flex items-center justify-center gap-2 min-h-[52px] px-5 rounded-2xl bg-light-secondary text-light-on-secondary hover:opacity-95 shrink-0"
          >
            <Icon name="auto_awesome" className="text-[20px]" fill />
            <span className="font-label text-[14px] font-bold">
              {t(langCode, 'createCustomLesson')}
            </span>
          </button>
        </section>

        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-[16px] font-semibold text-light-on-surface">
              {t(langCode, 'chooseLanguage')}
            </h2>
            <Icon name="translate" className="text-light-primary text-[18px]" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {catalog.languages.map((lang) => {
              const selected = lang.code === langCode;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => onPickLanguage(lang.code)}
                  aria-pressed={selected}
                  className={`min-h-[60px] rounded-2xl p-3 flex items-center justify-between gap-1.5 text-left transition-colors ${
                    selected
                      ? 'bg-primary-soft border-2 border-light-primary'
                      : 'bg-light-surface-container-lowest border border-light-outline-variant hover:bg-light-surface-container-low'
                  }`}
                >
                  <div className="min-w-0">
                    <span
                      className={`font-title text-[15px] font-semibold block truncate ${
                        selected ? 'text-light-primary' : 'text-light-on-surface'
                      }`}
                    >
                      {lang.label}
                    </span>
                    <span className="font-label text-[12px] text-light-on-surface-variant">
                      {lang.sublabel}
                    </span>
                  </div>
                  {selected && (
                    <Icon name="check_circle" className="text-light-primary text-[20px] shrink-0" fill />
                  )}
                </button>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="pt-2">
        <button
          type="button"
          onClick={onStartDashboard}
          className="w-full inline-flex items-center justify-center gap-2 min-h-[56px] px-6 py-3 rounded-2xl bg-light-primary text-light-on-primary hover:bg-light-primary-container active:scale-95 transition-all"
        >
          <Icon name="play_circle" className="text-[22px]" fill />
          <span className="font-label text-[15px] font-bold">{t(langCode, 'getStarted')}</span>
        </button>
      </footer>
    </div>
  );
}
