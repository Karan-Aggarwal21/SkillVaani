'use client';

import type { Catalog, CourseSummary, LearnerProgress } from '@/types/skillvaani';
import { Icon } from './Icon';

export function OnboardingView({
  catalog,
  progress,
  selectedCourse,
  onPickLanguage,
  onPickCourse,
  onStartDashboard,
  onStartCreate,
  onBackHome,
}: {
  catalog: Catalog;
  progress: LearnerProgress;
  selectedCourse: CourseSummary;
  onPickLanguage: (code: string) => void;
  onPickCourse: (courseId: string) => void;
  onStartDashboard: () => void;
  onStartCreate: () => void;
  onBackHome: () => void;
}) {
  return (
    <div className="min-h-screen md:min-h-0 max-w-4xl mx-auto flex flex-col justify-between px-4 py-6 md:px-6 md:py-8 gap-6">
      <header className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackHome}
          className="flex items-center gap-2.5 text-left hover:opacity-85"
        >
          <div className="w-11 h-11 rounded-2xl bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
            <Icon name="record_voice_over" className="text-[22px]" fill />
          </div>
          <div>
            <span className="font-title text-[20px] font-bold text-light-primary block leading-none">
              SkillVaani
            </span>
            <span className="font-label text-[12px] text-light-on-surface-variant">
              Get Started · Setup
            </span>
          </div>
        </button>
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-full bg-light-surface-container-low border border-light-outline-variant font-label text-[13px] font-semibold text-light-on-surface"
        >
          <Icon name="arrow_back" className="text-[16px]" />
          <span>Overview</span>
        </button>
      </header>

      <main className="flex flex-col gap-6 flex-1">
        <section className="ivory-blockprint border border-light-outline-variant rounded-3xl p-5 md:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <span className="font-label text-[12px] font-bold uppercase tracking-wide text-light-secondary">
              Welcome to SkillVaani
            </span>
            <h1 className="font-headline text-[28px] md:text-[34px] leading-tight font-bold text-light-on-surface mt-1">
              Learn practical trade skills in your own language
            </h1>
            <p className="font-body text-[14px] text-light-on-surface-variant mt-1.5 max-w-xl">
              Step 1: Choose your language. Step 2: Create a custom voice lesson for your machine or start a starter course.
            </p>
          </div>
          <button
            type="button"
            onClick={onStartCreate}
            className="inline-flex items-center justify-center gap-2 min-h-[52px] px-5 rounded-2xl bg-light-secondary text-light-on-secondary hover:opacity-95 shrink-0"
          >
            <Icon name="auto_awesome" className="text-[20px]" fill />
            <span className="font-label text-[14px] font-bold">Create Custom Lesson</span>
          </button>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-[16px] font-semibold text-light-on-surface">
                1. Choose Your Language
              </h2>
              <Icon name="translate" className="text-light-primary text-[18px]" />
            </div>
            <div className="grid grid-cols-2 gap-2 max-h-[280px] overflow-y-auto pr-1">
              {catalog.languages.map((lang) => {
                const selected = lang.code === progress.languageCode;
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

          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-[16px] font-semibold text-light-on-surface">
                2. Or Pick a Starter Course
              </h2>
              <Icon name="construction" className="text-light-secondary text-[18px]" />
            </div>
            <div className="flex flex-col gap-2.5">
              {catalog.courses.map((course) => {
                const selected = course.id === selectedCourse.id;
                const isSolar = course.id.includes('solar');
                return (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => onPickCourse(course.id)}
                    aria-pressed={selected}
                    className={`w-full rounded-[20px] p-3.5 flex items-center gap-3 text-left transition-colors ${
                      selected
                        ? 'bg-primary-soft border-2 border-light-primary'
                        : 'bg-light-surface-container-lowest border border-light-outline-variant hover:bg-light-surface-container-low'
                    }`}
                  >
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                        isSolar
                          ? 'bg-saffron-soft text-light-secondary'
                          : 'bg-light-primary text-light-on-primary'
                      }`}
                    >
                      <Icon name={course.icon} className="text-[24px]" fill />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3
                        className={`font-title text-[16px] font-semibold ${
                          selected ? 'text-light-primary' : 'text-light-on-surface'
                        }`}
                      >
                        {course.title}
                      </h3>
                      <p className="font-body text-[13px] text-light-on-surface-variant">
                        {course.subtitle}
                      </p>
                    </div>
                    {selected && (
                      <Icon name="check_circle" className="text-light-primary text-[20px] shrink-0" fill />
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </main>

      <footer className="pt-2 flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={onStartDashboard}
          className="flex-1 inline-flex items-center justify-center gap-2 min-h-[56px] px-6 py-3 rounded-2xl bg-light-primary text-light-on-primary hover:bg-light-primary-container active:scale-95 transition-all"
        >
          <Icon name="play_circle" className="text-[22px]" fill />
          <span className="font-label text-[15px] font-bold">Open {selectedCourse.title}</span>
        </button>
      </footer>
    </div>
  );
}
