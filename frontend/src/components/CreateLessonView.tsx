'use client';

import { skillVaaniApi } from '@/lib/api';
import { t } from '@/lib/i18n';
import type { Lesson } from '@/types/skillvaani';
import { useRef, useState } from 'react';
import { Icon } from './Icon';

const NICHES = [
  { name: 'AC Repair', icon: 'ac_unit' },
  { name: 'Electrical Work', icon: 'bolt' },
  { name: 'Plumbing', icon: 'plumbing' },
  { name: 'Tailoring', icon: 'checkroom' },
  { name: 'Mobile Repair', icon: 'smartphone' },
  { name: 'Solar Technician', icon: 'solar_power' },
];

export function CreateLessonView({
  languageCode,
  languageLabel,
  onGenerated,
  onError,
}: {
  languageCode: string;
  languageLabel: string;
  onGenerated: (lesson: Lesson) => void;
  onError: (msg: string) => void;
}) {
  const [niche, setNiche] = useState('AC Repair');
  const [isCustomNiche, setIsCustomNiche] = useState(false);
  const [customNiche, setCustomNiche] = useState('');
  const [equipmentType, setEquipmentType] = useState('');
  const [brand, setBrand] = useState('');
  const [manufacturingYear, setManufacturingYear] = useState('');
  const [model, setModel] = useState('');
  const [problem, setProblem] = useState('');
  const [generating, setGenerating] = useState(false);
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);

  async function toggleRecordProblem() {
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      onError('Microphone recording is unavailable in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        if (!blob.size) return;
        try {
          const stt = await skillVaaniApi.transcribeAudio(blob, languageCode);
          setProblem(stt.transcript);
        } catch (err) {
          onError(err instanceof Error ? err.message : 'Transcription failed');
        }
      };
      recorder.start();
      setRecording(true);
    } catch {
      onError('Microphone permission denied. Type your problem instead.');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const activeNiche = customNiche.trim() || niche;
    if (!activeNiche || !equipmentType.trim() || !problem.trim()) {
      onError('Please specify trade, equipment, and what you want to learn.');
      return;
    }
    setGenerating(true);
    try {
      const lesson = await skillVaaniApi.generateLesson({
        niche: activeNiche,
        equipmentType: equipmentType.trim(),
        brand: brand.trim() || undefined,
        model: model.trim() || undefined,
        manufacturingYear: manufacturingYear.trim() || undefined,
        problem: problem.trim(),
        languageCode,
      });
      onGenerated(lesson);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to generate lesson');
    } finally {
      setGenerating(false);
    }
  }

  function fillExample() {
    setNiche('AC Repair');
    setEquipmentType('Split AC');
    setBrand('Godrej');
    setManufacturingYear('2011');
    setModel('1.5T R22');
    setProblem(
      languageCode === 'hi-IN'
        ? '15 साल पुराने Godrej Split AC के refrigerant system, आम leak points और सुरक्षित gas pressure check के बारे में बताएं।'
        : 'Explain the refrigerant system, common leak points, and safe gas pressure check for this 15-year-old Godrej AC.',
    );
  }

  return (
    <div className="flex flex-col gap-5 px-4 pt-4 md:px-0 md:pt-0">
      <header className="pb-3 flex items-center justify-between gap-2 border-b border-light-outline-variant">
        <div>
          <span className="font-label text-[12px] text-light-secondary block">
            {t(languageCode, 'step1Header')}
          </span>
          <h1 className="font-headline text-[24px] font-semibold text-light-on-surface">
            {t(languageCode, 'createCustomLesson')}
          </h1>
        </div>
        <span className="px-3 py-1 rounded-full bg-primary-soft text-light-primary font-label text-[12px] font-semibold">
          {languageLabel}
        </span>
      </header>

      <section className="flex flex-col gap-2.5">
        <h2 className="font-title text-[16px] font-semibold text-light-on-surface">
          {t(languageCode, 'selectTrade')}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {NICHES.map((n) => {
            const selected = !isCustomNiche && !customNiche.trim() && niche === n.name;
            return (
              <button
                key={n.name}
                type="button"
                onClick={() => {
                  setNiche(n.name);
                  setIsCustomNiche(false);
                  setCustomNiche('');
                }}
                className={`min-h-[52px] rounded-2xl p-2.5 flex items-center gap-2 border text-left ${
                  selected
                    ? 'bg-primary-soft border-2 border-light-primary text-light-primary'
                    : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface'
                }`}
              >
                <Icon name={n.icon} className="text-[20px]" fill={selected} />
                <span className="font-label text-[13px] font-semibold truncate">{n.name}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setIsCustomNiche(true)}
            className={`min-h-[52px] rounded-2xl p-2.5 flex items-center gap-2 border text-left ${
              isCustomNiche || customNiche.trim()
                ? 'bg-saffron-soft border-2 border-light-secondary text-light-secondary'
                : 'bg-light-surface-container-lowest border-dashed border-light-outline text-light-on-surface'
            }`}
          >
            <Icon name="add_circle" className="text-[20px]" fill={isCustomNiche || Boolean(customNiche.trim())} />
            <span className="font-label text-[13px] font-semibold truncate">
              {t(languageCode, 'addCustomNiche')}
            </span>
          </button>
        </div>
        <input
          type="text"
          value={customNiche}
          onChange={(e) => {
            setCustomNiche(e.target.value);
            if (e.target.value.trim()) setIsCustomNiche(true);
          }}
          placeholder={t(languageCode, 'customNichePlaceholder')}
          className="w-full min-h-[46px] rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant px-3.5 text-[14px] focus:border-light-primary focus:outline-none"
        />
      </section>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-3xl p-4 flex flex-col gap-2.5">
          <h2 className="font-title text-[16px] font-semibold text-light-on-surface">
            {t(languageCode, 'specifyEquipment')}
          </h2>
          <input
            type="text"
            required
            value={equipmentType}
            onChange={(e) => setEquipmentType(e.target.value)}
            placeholder={t(languageCode, 'equipPlaceholder')}
            className="w-full min-h-[44px] rounded-xl bg-light-surface-container-low border border-light-outline-variant px-3 text-[14px]"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder={t(languageCode, 'brandPlaceholder')}
              className="w-full min-h-[44px] rounded-xl bg-light-surface-container-low border border-light-outline-variant px-3 text-[14px]"
            />
            <input
              type="text"
              value={manufacturingYear}
              onChange={(e) => setManufacturingYear(e.target.value)}
              placeholder={t(languageCode, 'yearPlaceholder')}
              className="w-full min-h-[44px] rounded-xl bg-light-surface-container-low border border-light-outline-variant px-3 text-[14px]"
            />
          </div>
          <input
            type="text"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder={t(languageCode, 'modelPlaceholder')}
            className="w-full min-h-[44px] rounded-xl bg-light-surface-container-low border border-light-outline-variant px-3 text-[14px]"
          />
        </section>

        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-3xl p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-title text-[16px] font-semibold text-light-on-surface">
              {t(languageCode, 'whatToLearn')}
            </h2>
            <button
              type="button"
              onClick={toggleRecordProblem}
              className={`inline-flex items-center gap-1 min-h-[38px] px-3 rounded-full ${
                recording
                  ? 'bg-light-error text-light-on-error listening-ring'
                  : 'bg-saffron-soft text-light-on-secondary-container'
              }`}
            >
              <Icon name={recording ? 'stop' : 'mic'} className="text-[18px]" fill />
              <span className="font-label text-[12px] font-semibold">
                {recording ? t(languageCode, 'stop') : t(languageCode, 'speak')}
              </span>
            </button>
          </div>
          <textarea
            rows={4}
            required
            value={problem}
            onChange={(e) => setProblem(e.target.value)}
            placeholder={t(languageCode, 'problemPlaceholder')}
            className="w-full rounded-xl bg-light-surface-container-low border border-light-outline-variant p-3 text-[14px]"
          />
          <button
            type="button"
            onClick={fillExample}
            className="self-start inline-flex items-center gap-1 px-3 py-1 rounded-full bg-light-surface-container-low border border-light-outline-variant font-label text-[12px] text-light-primary"
          >
            <Icon name="bolt" className="text-[14px]" />
            {t(languageCode, 'tryExample')}
          </button>
        </section>

        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={generating}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[56px] px-6 rounded-2xl bg-light-primary text-light-on-primary hover:bg-light-primary-container disabled:opacity-60"
          >
            <Icon name={generating ? 'hourglass_top' : 'auto_awesome'} className="text-[22px]" fill />
            <span className="font-label text-[15px] font-bold">
              {generating
                ? t(languageCode, 'generatingLessonBtn')
                : t(languageCode, 'generateLessonBtn')}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
