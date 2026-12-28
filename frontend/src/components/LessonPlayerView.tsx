'use client';

import { localize, skillVaaniApi } from '@/lib/api';
import { t } from '@/lib/i18n';
import type { Lesson, ScreenId } from '@/types/skillvaani';
import { useEffect, useState } from 'react';
import { Icon } from './Icon';

export function LessonPlayerView({
  lesson,
  languageCode,
  playing,
  pace,
  partIndex,
  onSelectPart,
  onTogglePlay,
  onRepeat,
  onSeek,
  onChangePace,
  onSpeakText,
  onComplete,
  onNavigate,
}: {
  lesson: Lesson;
  languageCode: string;
  playing: boolean;
  pace: number;
  partIndex: number;
  onSelectPart: (idx: number) => void;
  onTogglePlay: () => void;
  onRepeat: () => void;
  onSeek: (delta: number) => void;
  onChangePace: (pace: number) => void;
  onSpeakText: (text: string, label?: string) => void;
  onComplete: () => void;
  onNavigate: (screen: ScreenId) => void;
}) {
  const part = lesson.parts[partIndex] ?? lesson.parts[0];
  const generatedInDifferentLang = Boolean(
    lesson.isGenerated && lesson.languageCode && lesson.languageCode !== languageCode,
  );
  const rawScript = generatedInDifferentLang
    ? part?.script?.[lesson.languageCode!] ?? localize(part?.script, languageCode)
    : localize(part?.script, languageCode);
  const rawLabel = generatedInDifferentLang
    ? part?.label?.[lesson.languageCode!] ?? localize(part?.label, languageCode)
    : localize(part?.label, languageCode);

  const [displayScript, setDisplayScript] = useState(rawScript);
  const [displayLabel, setDisplayLabel] = useState(rawLabel);
  const [translatedMeanings, setTranslatedMeanings] = useState<Record<string, string>>({});
  const [translating, setTranslating] = useState(false);

  useEffect(() => {
    let active = true;
    const hasExactScript = !generatedInDifferentLang && Boolean(part?.script?.[languageCode]);
    const hasExactLabel = !generatedInDifferentLang && Boolean(part?.label?.[languageCode]);

    setDisplayScript(rawScript);
    setDisplayLabel(rawLabel);

    if (hasExactScript && hasExactLabel) {
      setTranslating(false);
    } else {
      setTranslating(true);
      Promise.all([
        hasExactScript ? Promise.resolve(rawScript) : skillVaaniApi.translate(rawScript, languageCode),
        hasExactLabel ? Promise.resolve(rawLabel) : skillVaaniApi.translate(rawLabel, languageCode),
      ])
        .then(([trScript, trLabel]) => {
          if (!active) return;
          setDisplayScript(trScript);
          setDisplayLabel(trLabel);
        })
        .catch(() => {
          // Keep fallback text if translation fails
        })
        .finally(() => {
          if (active) setTranslating(false);
        });
    }

    // Translate key term meanings if missing for the selected language
    const missingTerms = lesson.keyTerms.filter(
      (kt) => generatedInDifferentLang || !kt.meaning?.[languageCode],
    );
    if (missingTerms.length > 0) {
      Promise.all(
        missingTerms.map(async (kt) => {
          const base = generatedInDifferentLang
            ? kt.meaning?.[lesson.languageCode!] ?? localize(kt.meaning, languageCode)
            : localize(kt.meaning, languageCode);
          const translated = await skillVaaniApi.translate(base, languageCode).catch(() => base);
          return [kt.term, translated] as const;
        }),
      ).then((pairs) => {
        if (!active) return;
        setTranslatedMeanings(Object.fromEntries(pairs));
      });
    } else {
      setTranslatedMeanings({});
    }

    return () => {
      active = false;
    };
  }, [lesson, part, partIndex, languageCode, rawScript, rawLabel, generatedInDifferentLang]);

  return (
    <div className="flex flex-col gap-5 px-4 pt-4 md:px-0 md:pt-0">
      <header className="flex items-center justify-between gap-2 pb-2 border-b border-light-outline-variant">
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          aria-label="Go back"
          className="inline-flex items-center gap-1.5 h-10 px-3 rounded-full bg-light-surface-container-low text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container"
        >
          <Icon name="arrow_back" className="text-[18px]" />
          <span className="font-label text-[13px] font-semibold">{t(languageCode, 'back')}</span>
        </button>
        <div className="text-center flex-1 min-w-0">
          <span className="font-label text-[12px] text-light-primary block">
            {t(languageCode, 'step2Header')} ·{' '}
            {lesson.isGenerated
              ? t(languageCode, 'customAiLesson')
              : `${t(languageCode, 'lessonWord')} ${lesson.number}`}
          </span>
          <h1 className="font-title text-[17px] font-bold text-light-on-surface truncate">
            {lesson.title}
          </h1>
        </div>
        <div className="w-16 hidden sm:block" />
      </header>

      {lesson.context && (
        <div className="bg-saffron-soft border border-light-outline-variant rounded-2xl px-3.5 py-2.5 flex items-center gap-2">
          <Icon name="handyman" className="text-light-secondary text-[18px]" fill />
          <span className="font-label text-[12px] text-light-on-secondary-container truncate">
            {lesson.context.niche} · {lesson.context.brand || 'Equipment'}{' '}
            {lesson.context.model || ''}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        <section className="md:col-span-7 bg-light-primary-container text-light-on-primary-container rounded-3xl p-5 flex flex-col justify-between gap-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-[12px] text-saffron-soft">
              {t(languageCode, 'partOf')} {partIndex + 1} / {lesson.parts.length} · {displayLabel}
            </span>
            <span className="font-mono text-[12px] text-light-on-primary">
              {lesson.durationLabel}
            </span>
          </div>

          <p className="font-body text-[15px] leading-relaxed text-light-on-primary/95">
            {translating ? `${displayScript} ...` : displayScript}
          </p>

          <div className="flex items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => onSeek(-10)}
              aria-label="Rewind 10 seconds"
              className="w-11 h-11 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center"
            >
              <Icon name="replay_10" className="text-[22px]" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={playing ? 'Pause audio' : 'Play audio'}
              className="px-6 h-14 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center gap-2 shadow-md active:scale-95 transition-transform font-label text-[15px] font-bold"
            >
              <Icon name={playing ? 'pause' : 'play_arrow'} className="text-[26px]" fill />
              <span>{playing ? t(languageCode, 'pause') : t(languageCode, 'listen')}</span>
            </button>
            <button
              type="button"
              onClick={onRepeat}
              aria-label="Restart part"
              className="w-11 h-11 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center"
            >
              <Icon name="replay" className="text-[22px]" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5">
              {[0.75, 1, 1.25].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onChangePace(p)}
                  className={`px-2.5 py-1 rounded-full font-mono text-[12px] ${
                    pace === p
                      ? 'bg-light-secondary-container text-light-on-secondary-container'
                      : 'bg-light-primary text-light-on-primary/80'
                  }`}
                >
                  {p}x
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              {lesson.parts.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectPart(idx)}
                  className={`w-8 h-8 rounded-full font-mono text-[12px] ${
                    idx === partIndex
                      ? 'bg-light-on-primary text-light-primary font-bold'
                      : 'bg-light-primary text-light-on-primary/80'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="md:col-span-5 flex flex-col gap-2.5">
          <h2 className="font-title text-[16px] font-semibold text-light-on-surface">
            {t(languageCode, 'keyTerms')}
          </h2>
          <div className="flex flex-col gap-2">
            {lesson.keyTerms.map((kt) => {
              const meaning =
                (!generatedInDifferentLang && kt.meaning?.[languageCode]) ||
                translatedMeanings[kt.term] ||
                localize(kt.meaning, languageCode);
              return (
                <div
                  key={kt.term}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="font-title text-[15px] font-semibold text-light-primary block">
                      {kt.term}
                    </span>
                    <p className="font-body text-[13px] text-light-on-surface-variant">{meaning}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSpeakText(`${kt.term}. ${meaning}`, kt.term)}
                    aria-label={`Listen to ${kt.term}`}
                    className="w-10 h-10 rounded-full bg-saffron-soft text-light-on-secondary-container flex items-center justify-center shrink-0"
                  >
                    <Icon name="volume_up" className="text-[18px]" fill />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {lesson.communitySources && lesson.communitySources.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {lesson.communitySources.map((s) => (
            <span
              key={s.id}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-soft text-light-primary font-label text-[12px]"
            >
              <Icon name="verified_user" className="text-[14px]" fill />
              {t(languageCode, 'fieldInsight')}: {s.contributorName} ({s.yearsExperience} yrs)
            </span>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => onNavigate('ask')}
          className="min-h-[50px] rounded-2xl bg-saffron-soft text-light-on-secondary-container border border-light-outline-variant font-label text-[14px] font-semibold inline-flex items-center justify-center gap-1.5"
        >
          <Icon name="mic" className="text-[18px]" fill />
          {t(languageCode, 'askDoubtBtn')}
        </button>
        <button
          type="button"
          onClick={onComplete}
          className="min-h-[50px] rounded-2xl bg-light-primary text-light-on-primary font-label text-[14px] font-bold inline-flex items-center justify-center gap-1.5 hover:bg-light-primary-container"
        >
          <Icon name="check_circle" className="text-[18px]" fill />
          {t(languageCode, 'markUnderstood')}
        </button>
      </div>
    </div>
  );
}
