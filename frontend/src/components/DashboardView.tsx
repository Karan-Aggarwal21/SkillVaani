'use client';

import { t } from '@/lib/i18n';
import type { CourseDetail, LearnerProgress, Lesson, ScreenId } from '@/types/skillvaani';
import { Icon } from './Icon';

export function DashboardView({
  course,
  progress,
  languageLabel,
  generatedLessons,
  onNavigate,
  onOpenGenerated,
}: {
  course: CourseDetail;
  progress: LearnerProgress;
  languageLabel: string;
  generatedLessons: Lesson[];
  onNavigate: (screen: ScreenId) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenGenerated: (lesson: Lesson) => void;
}) {
  const langCode = progress.languageCode;

  return (
    <div className="flex flex-col gap-6 px-4 pt-4 md:px-0 md:pt-0">
      <header className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant md:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
            <Icon name="record_voice_over" className="text-[20px]" fill />
          </div>
          <div className="min-w-0">
            <span className="font-label text-[12px] text-light-on-surface-variant block">
              SkillVaani
            </span>
            <h1 className="font-title text-[17px] font-bold text-light-on-surface leading-tight truncate">
              {t(langCode, 'navHome')}
            </h1>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('onboarding')}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface shrink-0"
        >
          <Icon name="translate" className="text-[16px] text-light-primary" />
          <span className="font-label text-[13px] font-semibold">{languageLabel}</span>
        </button>
      </header>

      <section className="bg-primary-soft border border-light-primary/25 rounded-2xl p-3.5 flex items-center gap-2.5">
        <Icon name="route" className="text-light-primary text-[22px] shrink-0" fill />
        <p className="font-body text-[13px] text-light-on-surface">{t(langCode, 'howItWorks')}</p>
      </section>

      <article className="w-full ivory-blockprint border-2 border-light-secondary-container rounded-3xl p-5 flex flex-col justify-between gap-4 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="font-label text-[12px] font-semibold text-light-secondary uppercase tracking-wide">
              {t(langCode, 'recommendedCustom')}
            </span>
            <h2 className="font-headline text-[24px] font-semibold text-light-on-surface mt-0.5">
              {t(langCode, 'needHelpMachine')}
            </h2>
            <p className="font-body text-[14px] text-light-on-surface-variant mt-1">
              {t(langCode, 'needHelpMachineSub')}
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-saffron-soft text-light-secondary flex items-center justify-center shrink-0">
            <Icon name={course.icon || 'handyman'} className="text-[24px]" fill />
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('create')}
          className="w-full inline-flex items-center justify-center gap-2 min-h-[52px] px-4 rounded-2xl bg-light-secondary text-light-on-secondary hover:opacity-95 active:scale-95"
        >
          <Icon name="auto_awesome" className="text-[20px]" fill />
          <span className="font-label text-[15px] font-bold">
            {t(langCode, 'createCustomLesson')}
          </span>
        </button>
      </article>

      {generatedLessons.length > 0 && (
        <section className="flex flex-col gap-2.5" aria-label="Your Custom Lessons">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-[22px] font-semibold text-light-on-surface">
              {t(langCode, 'yourCustomLessons')}
            </h2>
            <span className="font-label text-[13px] text-light-on-surface-variant">
              {generatedLessons.length} {t(langCode, 'saved')}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {generatedLessons.map((gl) => (
              <article
                key={gl.id}
                className="w-full bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl p-3.5 flex items-center gap-3 shadow-sm"
              >
                <div className="w-11 h-11 rounded-xl bg-saffron-soft text-light-secondary flex items-center justify-center shrink-0">
                  <Icon name={gl.icon || 'handyman'} className="text-[20px]" fill />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="font-label text-[12px] text-light-secondary block truncate">
                    {gl.context?.niche || 'Custom'} · {gl.context?.brand || 'AI Lesson'}
                  </span>
                  <h3 className="font-title text-[15px] font-semibold text-light-on-surface truncate">
                    {gl.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenGenerated(gl)}
                  aria-label={`Play ${gl.title}`}
                  className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-primary text-light-on-primary shrink-0"
                >
                  <Icon name="play_arrow" className="text-[20px]" fill />
                </button>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
