'use client';

import { skillVaaniApi } from '@/lib/api';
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
    if (!equipmentType.trim() || !problem.trim()) {
      onError('Please specify equipment and what you want to learn.');
      return;
    }
    setGenerating(true);
    try {
      const lesson = await skillVaaniApi.generateLesson({
        niche,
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
      'Explain the refrigerant system, common leak points, and safe gas pressure check for this 15-year-old Godrej AC.',
    );
  }

  return (
    <div className="flex flex-col gap-5 px-4 pt-4 md:px-0 md:pt-0">
      <header className="pb-3 flex items-center justify-between gap-2 border-b border-light-outline-variant">
        <div>
          <span className="font-label text-[12px] text-light-secondary block">
            Step 1 of 4 · Personalized Voice Lesson
          </span>
          <h1 className="font-headline text-[24px] font-semibold text-light-on-surface">
            Create Custom Voice Lesson
          </h1>
        </div>
        <span className="px-3 py-1 rounded-full bg-primary-soft text-light-primary font-label text-[12px] font-semibold">
          {languageLabel}
        </span>
      </header>

      <section className="flex flex-col gap-2">
        <h2 className="font-title text-[16px] font-semibold text-light-on-surface">
          1. Select Your Trade (Niche)
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {NICHES.map((n) => {
            const selected = niche === n.name;
            return (
              <button
                key={n.name}
                type="button"
                onClick={() => setNiche(n.name)}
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
        </div>
      </section>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-3xl p-4 flex flex-col gap-2.5">
          <h2 className="font-title text-[16px] font-semibold text-light-on-surface">
            2. Specify Equipment
          </h2>
          <input
            type="text"
            required
            value={equipmentType}
            onChange={(e) => setEquipmentType(e.target.value)}
            placeholder="Equipment type (e.g. Split AC, Lockstitch Machine)"
            className="w-full min-h-[44px] rounded-xl bg-light-surface-container-low border border-light-outline-variant px-3 text-[14px]"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Brand (e.g. Godrej)"
              className="w-full min-h-[44px] rounded-xl bg-light-surface-container-low border border-light-outline-variant px-3 text-[14px]"
            />
            <input
              type="text"
              value={manufacturingYear}
              onChange={(e) => setManufacturingYear(e.target.value)}
              placeholder="Year (e.g. 2011)"
              className="w-full min-h-[44px] rounded-xl bg-light-surface-container-low border border-light-outline-variant px-3 text-[14px]"
            />
          </div>
          <input
            type="text"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder="Model (optional, e.g. 1.5T R22)"
            className="w-full min-h-[44px] rounded-xl bg-light-surface-container-low border border-light-outline-variant px-3 text-[14px]"
          />
        </section>

        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-3xl p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-title text-[16px] font-semibold text-light-on-surface">
              3. What do you want to learn?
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
                {recording ? 'Stop' : 'Speak'}
              </span>
            </button>
          </div>
          <textarea
            rows={4}
            required
            value={problem}
            onChange={(e) => setProblem(e.target.value)}
            placeholder="Describe the problem or topic..."
            className="w-full rounded-xl bg-light-surface-container-low border border-light-outline-variant p-3 text-[14px]"
          />
          <button
            type="button"
            onClick={fillExample}
            className="self-start inline-flex items-center gap-1 px-3 py-1 rounded-full bg-light-surface-container-low border border-light-outline-variant font-label text-[12px] text-light-primary"
          >
            <Icon name="bolt" className="text-[14px]" />
            Try example: 15-year-old Godrej AC refrigerant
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
              {generating ? 'Researching & Generating Voice Lesson...' : 'Generate Voice Lesson'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
