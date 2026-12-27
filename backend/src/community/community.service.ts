import { BadRequestException, Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { SupabaseService } from '../database/supabase.service';
import { SarvamLlmService } from '../sarvam/sarvam-llm.service';
import { SarvamService } from '../sarvam/sarvam.service';
import {
  ContributionStatus,
  ContributorStats,
  ExpertContribution,
  PrismReviewScore,
} from './community.types';

const REWARD_POINTS_ON_APPROVAL = 50;

const SEEDED_CONTRIBUTIONS: ExpertContribution[] = [
  {
    id: 'exp-godrej-ac-r22',
    contributorName: 'Ramesh Sharma',
    yearsExperience: 18,
    niche: 'AC Repair',
    equipmentType: 'Split / Window AC',
    brand: 'Godrej',
    model: '1.5T R22 Series (2009-2013)',
    manufacturingYear: '2011',
    languageCode: 'hi-IN',
    transcript:
      '15 saal purane Godrej AC mein R22 refrigerant use hota hai. Sabse pehle suction line par frost aur flare nut par oil stain check karein; aksar capillary tube ya evaporator U-bend se slow leak hota hai.',
    practicalObservations:
      'Older 2009-2013 Godrej ACs use R22 refrigerant and thicker copper coils, but flare nuts and evaporator U-bends develop micro-leaks over time.',
    recommendations:
      'Check suction line pressure (60-65 PSI running for R22), inspect flare joints for oil residue, flush with nitrogen before brazing, and never mix R22 with R32/R410A.',
    status: 'approved',
    rewardPoints: 50,
    createdAt: '2026-01-15T10:00:00.000Z',
    reviewedAt: '2026-01-15T11:00:00.000Z',
    reviewNote: 'Verified practical R22 diagnostic guidance.',
  },
  {
    id: 'exp-mcb-tripping-field',
    contributorName: 'Suresh Nair',
    yearsExperience: 14,
    niche: 'Electrical Work',
    equipmentType: 'Distribution Board / MCB',
    brand: 'Havells / Anchor',
    model: '16A-32A Type-C MCB',
    languageCode: 'en-IN',
    transcript:
      'If a 16A MCB trips only after 10 minutes of AC or geyser run, check for loose terminal screws causing thermal overload, not just short circuit.',
    practicalObservations:
      'Loose neutral or phase lug at the MCB terminal heats up the bimetallic strip, causing delayed thermal tripping even under normal load current.',
    recommendations:
      'Tighten terminal lugs, inspect for burnt insulation, and measure running current with a clamp meter before replacing the MCB.',
    status: 'approved',
    rewardPoints: 50,
    createdAt: '2026-01-20T09:30:00.000Z',
    reviewedAt: '2026-01-20T10:15:00.000Z',
    reviewNote: 'Clear field diagnostic check.',
  },
  {
    id: 'exp-tailor-jukibobbin',
    contributorName: 'Meena Devi',
    yearsExperience: 22,
    niche: 'Tailoring',
    equipmentType: 'Lockstitch Sewing Machine',
    brand: 'Usha / Juki',
    model: 'DDL-8100 / Domestic Umbrella',
    languageCode: 'hi-IN',
    transcript:
      'Agar neeche ka dhaga guchha ban raha hai to upar ka tension disc check karein aur bobbin case ka chhota screw halka sa tight karein.',
    practicalObservations:
      'Thread bunching under the fabric (bird-nesting) is usually caused by upper thread missing the tension disc or lint jammed inside the bobbin case spring.',
    recommendations:
      'Rethread the upper path with presser foot raised, clean lint under the feed dog, and adjust bobbin case tension screw by quarter turns only.',
    status: 'approved',
    rewardPoints: 50,
    createdAt: '2026-02-02T08:00:00.000Z',
    reviewedAt: '2026-02-02T09:00:00.000Z',
    reviewNote: 'Verified tailoring machine troubleshooting tip.',
  },
];

@Injectable()
export class CommunityService implements OnModuleInit {
  private readonly logger = new Logger(CommunityService.name);
  private readonly filePath: string;
  private readonly audioDir: string;
  private entries: ExpertContribution[];

  constructor(
    private readonly sarvam: SarvamService,
    private readonly llm: SarvamLlmService,
    private readonly supabase: SupabaseService,
  ) {
    const dataDir = resolve(__dirname, '..', '..', 'data');
    mkdirSync(dataDir, { recursive: true });
    this.filePath = join(dataDir, 'community.json');
    this.audioDir = join(dataDir, 'community-audio');
    mkdirSync(this.audioDir, { recursive: true });
    this.entries = this.load();
  }

  async onModuleInit(): Promise<void> {
    const client = this.supabase.client;
    if (!client) return;

    const { data, error } = await client
      .from('community_contributions')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      this.logger.warn(`Supabase community_contributions load failed: ${error.message}`);
      return;
    }

    if (!data?.length) {
      for (const seed of SEEDED_CONTRIBUTIONS) {
        await this.upsertSupabaseEntry(seed);
      }
      return;
    }

    this.entries = data.map((row) => ({
      id: row.id,
      contributorName: row.contributor_name,
      yearsExperience: row.years_experience,
      niche: row.niche,
      equipmentType: row.equipment_type,
      brand: row.brand,
      model: row.model,
      manufacturingYear: row.manufacturing_year ?? undefined,
      languageCode: row.language_code,
      transcript: row.transcript ?? '',
      practicalObservations: row.practical_observations,
      recommendations: row.recommendations,
      audioFilename: row.audio_path ?? undefined,
      status: row.status as ContributionStatus,
      rewardPoints: row.reward_points ?? 0,
      prismScore: (row.prism_score as PrismReviewScore) ?? undefined,
      createdAt: row.created_at,
      reviewedAt: row.reviewed_at ?? undefined,
      reviewNote: row.review_note ?? undefined,
    }));
  }

  private async upsertSupabaseEntry(entry: ExpertContribution): Promise<void> {
    const client = this.supabase.client;
    if (!client) return;
    const { error } = await client.from('community_contributions').upsert({
      id: entry.id,
      contributor_name: entry.contributorName,
      years_experience: entry.yearsExperience,
      niche: entry.niche,
      equipment_type: entry.equipmentType,
      brand: entry.brand,
      model: entry.model,
      manufacturing_year: entry.manufacturingYear ?? null,
      language_code: entry.languageCode,
      transcript: entry.transcript,
      practical_observations: entry.practicalObservations,
      recommendations: entry.recommendations,
      audio_path: entry.audioFilename ?? null,
      status: entry.status,
      reward_points: entry.rewardPoints,
      prism_score: entry.prismScore ?? null,
      embedding: entry.embedding ?? null,
      created_at: entry.createdAt,
      reviewed_at: entry.reviewedAt ?? null,
      review_note: entry.reviewNote ?? null,
    });
    if (error) this.logger.warn(`Supabase community_contributions upsert failed: ${error.message}`);
  }

  private load(): ExpertContribution[] {
    if (!existsSync(this.filePath)) {
      writeFileSync(this.filePath, JSON.stringify(SEEDED_CONTRIBUTIONS, null, 2), 'utf8');
      return [...SEEDED_CONTRIBUTIONS];
    }
    try {
      const parsed = JSON.parse(readFileSync(this.filePath, 'utf8')) as ExpertContribution[];
      return Array.isArray(parsed) && parsed.length ? parsed : [...SEEDED_CONTRIBUTIONS];
    } catch {
      return [...SEEDED_CONTRIBUTIONS];
    }
  }

  private save(entry?: ExpertContribution): void {
    if (this.supabase.isEnabled) {
      if (entry) void this.upsertSupabaseEntry(entry);
      return;
    }
    writeFileSync(this.filePath, JSON.stringify(this.entries, null, 2), 'utf8');
  }

  getAudioPath(filename: string): string {
    const safe = filename.replace(/[^a-zA-Z0-9._-]/g, '');
    return join(this.audioDir, safe);
  }

  list(filter?: { status?: ContributionStatus; niche?: string }): ExpertContribution[] {
    return this.entries
      .filter((e) => (!filter?.status || e.status === filter.status))
      .filter((e) => (!filter?.niche || e.niche.toLowerCase() === filter.niche.toLowerCase()))
      .map(({ embedding: _emb, ...rest }) => rest);
  }

  leaderboard(): ContributorStats[] {
    const map = new Map<string, ContributorStats>();
    for (const e of this.entries) {
      const existing = map.get(e.contributorName) ?? {
        contributorName: e.contributorName,
        totalPoints: 0,
        approvedCount: 0,
        pendingCount: 0,
      };
      existing.totalPoints += e.rewardPoints;
      if (e.status === 'approved') existing.approvedCount += 1;
      if (e.status === 'pending') existing.pendingCount += 1;
      map.set(e.contributorName, existing);
    }
    return Array.from(map.values()).sort((a, b) => b.totalPoints - a.totalPoints);
  }

  async submit(input: {
    contributorName: string;
    yearsExperience: number;
    niche: string;
    equipmentType: string;
    brand?: string;
    model?: string;
    manufacturingYear?: string;
    languageCode: string;
    transcript?: string;
    practicalObservations?: string;
    recommendations?: string;
    file?: Express.Multer.File;
  }): Promise<ExpertContribution> {
    const id = `exp-${randomUUID().slice(0, 8)}`;
    let transcript = (input.transcript ?? '').trim();
    let audioFilename: string | undefined;

    if (input.file?.buffer?.length) {
      const ext = (input.file.originalname?.split('.').pop() || 'webm').replace(/[^a-z0-9]/gi, '');
      audioFilename = `${id}.${ext || 'webm'}`;
      if (this.supabase.client) {
        const { error: uploadErr } = await this.supabase.client.storage
          .from('community-audio')
          .upload(audioFilename, input.file.buffer, {
            contentType: input.file.mimetype || 'audio/webm',
            upsert: true,
          });
        if (uploadErr) {
          this.logger.warn(`Supabase Storage upload failed: ${uploadErr.message}`);
          writeFileSync(join(this.audioDir, audioFilename), input.file.buffer);
        }
      } else {
        writeFileSync(join(this.audioDir, audioFilename), input.file.buffer);
      }
      if (!transcript) {
        const stt = await this.sarvam.transcribe(
          input.file,
          input.languageCode,
          [input.niche, input.equipmentType, input.brand ?? '', input.model ?? ''].filter(Boolean),
        );
        transcript = stt.transcript;
      }
    }

    const practicalObservations = (input.practicalObservations ?? '').trim() || transcript;
    const recommendations = (input.recommendations ?? '').trim();
    if (!transcript && !practicalObservations) {
      throw new BadRequestException('Provide a voice recording or practical observation text');
    }

    const prismScore = await this.scoreWithPrism({
      niche: input.niche,
      equipment: `${input.brand ?? ''} ${input.model ?? ''} ${input.equipmentType}`.trim(),
      transcript,
      practicalObservations,
      recommendations,
    });

    const entry: ExpertContribution = {
      id,
      contributorName: input.contributorName.trim(),
      yearsExperience: Number(input.yearsExperience) || 1,
      niche: input.niche.trim(),
      equipmentType: input.equipmentType.trim(),
      brand: (input.brand ?? '').trim() || 'Generic',
      model: (input.model ?? '').trim() || 'Standard',
      manufacturingYear: input.manufacturingYear?.trim() || undefined,
      languageCode: input.languageCode || 'en-IN',
      transcript,
      practicalObservations,
      recommendations: recommendations || transcript,
      audioFilename,
      status: 'pending',
      rewardPoints: 0,
      prismScore: prismScore ?? undefined,
      createdAt: new Date().toISOString(),
    };

    this.entries.unshift(entry);
    this.save(entry);
    const { embedding: _emb, ...safeEntry } = entry;
    return safeEntry;
  }

  async review(
    id: string,
    status: 'approved' | 'rejected',
    reviewNote?: string,
  ): Promise<ExpertContribution> {
    const entry = this.entries.find((e) => e.id === id);
    if (!entry) throw new NotFoundException(`Contribution not found: ${id}`);

    entry.status = status;
    entry.reviewedAt = new Date().toISOString();
    if (reviewNote) entry.reviewNote = reviewNote.trim();
    if (status === 'approved' && entry.rewardPoints === 0) {
      entry.rewardPoints = REWARD_POINTS_ON_APPROVAL;
      const docText = `${entry.niche} ${entry.brand} ${entry.model} ${entry.equipmentType}: ${entry.practicalObservations} ${entry.recommendations}`;
      const vec = await this.llm.embed(docText, 'document');
      if (vec) entry.embedding = vec;
    }

    this.save(entry);
    const { embedding: _emb, ...safeEntry } = entry;
    return safeEntry;
  }

  async searchRelevant(
    query: string,
    niche?: string,
    brand?: string,
    limit = 3,
  ): Promise<ExpertContribution[]> {
    const approved = this.entries.filter((e) => e.status === 'approved');
    if (!approved.length) return [];

    const queryVec = await this.llm.embed(`${niche ?? ''} ${brand ?? ''} ${query}`.trim(), 'query');

    if (queryVec && this.supabase.client) {
      const { data: vecMatches } = await this.supabase.client.rpc(
        'match_community_contributions',
        { query_embedding: queryVec, match_count: limit },
      );
      if (Array.isArray(vecMatches) && vecMatches.length) {
        const ids = vecMatches.map((m: { id: string }) => m.id);
        return approved
          .filter((e) => ids.includes(e.id))
          .slice(0, limit)
          .map(({ embedding: _emb, ...rest }) => rest);
      }
    }
    const tokens = query
      .toLowerCase()
      .split(/\W+/)
      .filter((t) => t.length > 2);

    const scored = approved.map((entry) => {
      let score = 0;
      if (niche && entry.niche.toLowerCase().includes(niche.toLowerCase())) score += 2.5;
      if (brand && entry.brand.toLowerCase().includes(brand.toLowerCase())) score += 2.5;

      const haystack = `${entry.niche} ${entry.equipmentType} ${entry.brand} ${entry.model} ${entry.practicalObservations} ${entry.recommendations} ${entry.transcript}`.toLowerCase();
      for (const tok of tokens) {
        if (haystack.includes(tok)) score += 1;
      }

      if (queryVec && entry.embedding?.length === queryVec.length) {
        const dot = queryVec.reduce((sum, v, i) => sum + v * entry.embedding![i], 0);
        score += dot * 4;
      }
      return { entry, score };
    });

    return scored
      .filter((item) => item.score > 0.5)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ entry }) => {
        const { embedding: _emb, ...rest } = entry;
        return rest;
      });
  }

  private async scoreWithPrism(state: Record<string, unknown>): Promise<PrismReviewScore | null> {
    const res = await this.llm.evaluateDecision(state, {
      practical_and_safe: {
        type: 'noul',
        instructions: 'Is this vocational tip practical, accurate, and safe for a field technician?',
      },
      usefulness: {
        type: 'score',
        instructions: 'Rate how useful this tip is for troubleshooting real-world equipment.',
        criteria: ['Not useful', 'Somewhat useful', 'Very practical and actionable'],
      },
    });
    if (!res?.answers) return null;
    const noul = res.answers.practical_and_safe;
    const usefulness = res.answers.usefulness as { expected_score?: number; score?: number } | undefined;
    return {
      isSafeAndPractical: typeof noul === 'number' ? Number(noul.toFixed(2)) : undefined,
      usefulnessScore:
        typeof usefulness?.expected_score === 'number'
          ? Number(usefulness.expected_score.toFixed(2))
          : undefined,
    };
  }
}
