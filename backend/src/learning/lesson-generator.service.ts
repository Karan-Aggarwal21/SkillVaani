import { BadRequestException, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { EnvService } from '../config/env';
import { CoursesService } from '../courses/courses.service';
import { Lesson } from '../courses/course.types';
import { CommunityService } from '../community/community.service';
import { SupabaseService } from '../database/supabase.service';
import { SarvamDocAiService } from '../sarvam/sarvam-doc-ai.service';
import { SarvamLlmService } from '../sarvam/sarvam-llm.service';
import { SarvamService } from '../sarvam/sarvam.service';
import { WebSearchService } from './web-search.service';

export interface EquipmentContext {
  niche: string;
  equipmentType: string;
  brand?: string;
  model?: string;
  manufacturingYear?: string;
  problem: string;
}

export interface GeneratedLesson extends Lesson {
  isGenerated: true;
  languageCode: string;
  context: EquipmentContext;
  researchSummary: string;
  communitySources: Array<{ id: string; contributorName: string; yearsExperience: number }>;
  webSources: Array<{ title: string; url: string }>;
  modelsUsed: { research: string; content: string };
  createdAt: string;
}

interface ResearchBrief {
  technicalSummary: string;
  safetyWarnings: string[];
  components: Array<{ name: string; role: string }>;
  diagnosticSteps: string[];
  commonPitfalls: string[];
  sources?: string[];
  unverified?: boolean;
}

interface ContentLessonDraft {
  title: string;
  subtitle: string;
  durationLabel: string;
  parts: Array<{ label: string; script: string }>;
  keyTerms: Array<{ term: string; meaning: string }>;
  quiz: Array<{
    question: string;
    options: Array<{ id: string; label: string; icon: string }>;
    correctOptionId: string;
    explanation: string;
  }>;
}

const NICHE_ICONS: Record<string, string> = {
  'ac repair': 'ac_unit',
  'electrical work': 'bolt',
  plumbing: 'plumbing',
  tailoring: 'checkroom',
  'mobile repair': 'smartphone',
  'solar technician': 'solar_power',
};

@Injectable()
export class LessonGeneratorService implements OnModuleInit {
  private readonly logger = new Logger(LessonGeneratorService.name);
  private readonly filePath: string;
  private lessons: GeneratedLesson[];

  constructor(
    private readonly env: EnvService,
    private readonly courses: CoursesService,
    private readonly community: CommunityService,
    private readonly sarvam: SarvamService,
    private readonly llm: SarvamLlmService,
    private readonly docAi: SarvamDocAiService,
    private readonly supabase: SupabaseService,
    private readonly webSearch: WebSearchService,
  ) {
    const dataDir = resolve(__dirname, '..', '..', 'data');
    mkdirSync(dataDir, { recursive: true });
    this.filePath = join(dataDir, 'generated-lessons.json');
    this.lessons = this.load();
  }

  async onModuleInit(): Promise<void> {
    const client = this.supabase.client;
    if (!client) return;

    const { data, error } = await client
      .from('generated_lessons')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);

    if (error) {
      this.logger.warn(`Supabase generated_lessons load failed: ${error.message}`);
      return;
    }

    if (data?.length) {
      this.lessons = data.map((row, idx) => ({
        id: row.id,
        isGenerated: true,
        languageCode: row.language_code,
        number: data.length - idx,
        title: row.title,
        subtitle: row.subtitle,
        durationLabel: row.duration_label,
        icon: row.icon,
        context: row.context as EquipmentContext,
        parts: row.parts as GeneratedLesson['parts'],
        keyTerms: row.key_terms as GeneratedLesson['keyTerms'],
        doubts: [],
        quiz: row.quiz as GeneratedLesson['quiz'],
        researchSummary: row.research_summary ?? '',
        communitySources: (row.community_sources as GeneratedLesson['communitySources']) ?? [],
        webSources: [],
        modelsUsed: (row.models_used as GeneratedLesson['modelsUsed']) ?? { research: '', content: '' },
        createdAt: row.created_at,
      }));
    }
  }

  private load(): GeneratedLesson[] {
    if (!existsSync(this.filePath)) return [];
    try {
      const parsed = JSON.parse(readFileSync(this.filePath, 'utf8')) as GeneratedLesson[];
      if (!Array.isArray(parsed)) return [];
      // Clean up legacy entries where non-English text was duplicated under 'en-IN'
      return parsed.map((lesson) => {
        if (!lesson.languageCode || lesson.languageCode === 'en-IN') return lesson;
        const lc = lesson.languageCode;
        return {
          ...lesson,
          parts: (lesson.parts ?? []).map((p) => ({
            label: p.label?.[lc] ? { [lc]: p.label[lc] } : p.label,
            script: p.script?.[lc] ? { [lc]: p.script[lc] } : p.script,
          })),
          keyTerms: (lesson.keyTerms ?? []).map((kt) => ({
            ...kt,
            meaning: kt.meaning?.[lc] ? { [lc]: kt.meaning[lc] } : kt.meaning,
          })),
        };
      });
    } catch {
      return [];
    }
  }

  private save(newLesson?: GeneratedLesson): void {
    if (this.supabase.isEnabled && newLesson) {
      void this.persistLessonToSupabase(newLesson);
      return;
    }
    if (!this.supabase.isEnabled) {
      writeFileSync(this.filePath, JSON.stringify(this.lessons.slice(0, 30), null, 2), 'utf8');
    }
  }

  private async persistLessonToSupabase(lesson: GeneratedLesson): Promise<void> {
    const client = this.supabase.client;
    if (!client) return;
    const { error } = await client.from('generated_lessons').insert({
      id: lesson.id,
      learner_id: this.env.learnerId,
      language_code: lesson.languageCode,
      title: lesson.title,
      subtitle: lesson.subtitle,
      duration_label: lesson.durationLabel,
      icon: lesson.icon,
      context: lesson.context,
      parts: lesson.parts,
      key_terms: lesson.keyTerms,
      quiz: lesson.quiz,
      research_summary: lesson.researchSummary,
      community_sources: lesson.communitySources,
      models_used: lesson.modelsUsed,
      created_at: lesson.createdAt,
    });
    if (error) this.logger.warn(`Supabase generated_lessons insert failed: ${error.message}`);
  }

  list(): GeneratedLesson[] {
    return this.lessons;
  }

  findById(lessonId: string): GeneratedLesson | undefined {
    return this.lessons.find((l) => l.id === lessonId);
  }

  async generateFromDocument(input: {
    file: Express.Multer.File;
    languageCode: string;
    niche?: string;
    equipmentType?: string;
    brand?: string;
    problem?: string;
    contentType?: 'printed' | 'handwritten' | 'mixed';
  }): Promise<GeneratedLesson> {
    const lang = this.courses.getLanguage(input.languageCode);
    if (!lang) throw new BadRequestException(`Unsupported language_code: ${input.languageCode}`);

    const parsed = await this.docAi.parseDocument(
      input.file,
      'en-IN',
      input.contentType ?? 'mixed',
    );

    const focusPrompt =
      (input.problem ?? '').trim() ||
      'Explain the key instructions, specs, error codes, and safety steps from this document.';

    const context: EquipmentContext = {
      niche: (input.niche ?? '').trim() || 'Technical Manual',
      equipmentType: (input.equipmentType ?? '').trim() || parsed.filename,
      brand: input.brand?.trim() || undefined,
      problem: `${focusPrompt}\n\n[Extracted from ${parsed.filename}]\n${parsed.text}`,
    };

    return this.generateFromContext(context, lang, { documentOnly: true });
  }

  async generate(input: {
    niche: string;
    equipmentType: string;
    brand?: string;
    model?: string;
    manufacturingYear?: string;
    problem?: string;
    languageCode: string;
    file?: Express.Multer.File;
  }): Promise<GeneratedLesson> {
    const lang = this.courses.getLanguage(input.languageCode);
    if (!lang) throw new BadRequestException(`Unsupported language_code: ${input.languageCode}`);

    let problem = (input.problem ?? '').trim();
    if (!problem && input.file?.buffer?.length) {
      const stt = await this.sarvam.transcribe(
        input.file,
        input.languageCode,
        [input.niche, input.equipmentType, input.brand ?? '', input.model ?? ''].filter(Boolean),
      );
      problem = stt.transcript;
    }
    if (!problem) {
      throw new BadRequestException('Describe the problem in text or voice');
    }

    const context: EquipmentContext = {
      niche: input.niche.trim(),
      equipmentType: input.equipmentType.trim(),
      brand: input.brand?.trim() || undefined,
      model: input.model?.trim() || undefined,
      manufacturingYear: input.manufacturingYear?.trim() || undefined,
      problem,
    };

    return this.generateFromContext(context, lang, { documentOnly: true });
  }

  private async generateFromContext(
    context: EquipmentContext,
    lang: { code: string; label: string; sublabel: string },
    options: { documentOnly?: boolean } = {},
  ): Promise<GeneratedLesson> {
    const isDocOnly = Boolean(options.documentOnly);

    const communityTips = isDocOnly
      ? []
      : await this.community.searchRelevant(
          `${context.equipmentType} ${context.model ?? ''} ${context.problem}`,
          context.niche,
          context.brand,
          3,
        );

    const communityBlock = communityTips.length
      ? communityTips
          .map(
            (t) =>
              `- Expert ${t.contributorName} (${t.yearsExperience} yrs exp, ${t.brand} ${t.model}): ${t.practicalObservations} Recommendation: ${t.recommendations}`,
          )
          .join('\n')
      : 'None available yet for this exact model.';

    const webResults = isDocOnly
      ? []
      : await this.webSearch.search(
          [context.brand, context.model, context.equipmentType, context.problem].filter(Boolean).join(' '),
          'Verify technical specifications, common faults, and repair guidance for this exact equipment before writing a vocational lesson',
        );
    const webBlock = webResults.length
      ? webResults
          .slice(0, 5)
          .map((r, i) => `[${i + 1}] ${r.title} (${r.url}): ${r.snippet}`)
          .join('\n')
      : 'None available — do not invent model-specific facts or numbers.';

    // Stage 1: Research LLM (strictly grounded in document text when documentOnly, else web + community)
    const researchPrompt = isDocOnly
      ? `Uploaded Document (${context.equipmentType}):\n${context.problem}`
      : [
          `Niche: ${context.niche}`,
          `Equipment: ${context.equipmentType}`,
          `Brand: ${context.brand ?? 'Unspecified'}`,
          `Model: ${context.model ?? 'Unspecified'}`,
          `Manufacturing Year: ${context.manufacturingYear ?? 'Unspecified'}`,
          `Learner Goal / Problem: ${context.problem}`,
          `Verified Field Expert Tips:\n${communityBlock}`,
          `Web Search Evidence:\n${webBlock}`,
        ].join('\n');

    const researchSystemPrompt = isDocOnly
      ? 'You are the SkillVaani Document Analyst LLM. Analyze ONLY the uploaded document text and the user question provided. Do NOT add outside topics, unrelated trades, or external information not present in the document. Return ONLY valid JSON with keys: technicalSummary (string), safetyWarnings (string[]), components (array of {name, role}), diagnosticSteps (string[]), commonPitfalls (string[]), sources (string[]), unverified (boolean). Stick strictly to facts present in the document.'
      : 'You are the SkillVaani Technical Research LLM for Indian vocational technicians. Return ONLY valid JSON with keys: technicalSummary (string), safetyWarnings (string[]), components (array of {name, role}), diagnosticSteps (string[]), commonPitfalls (string[]), sources (string[] of URLs actually used), unverified (boolean). Base every model-specific fact, pressure, rating, or year claim ONLY on the provided Web Search Evidence or relevant Verified Field Expert Tips. Ignore expert tips about unrelated equipment. If exact specs are absent, state clearly that they are unavailable instead of guessing. Set unverified to true ONLY when you must rely on general knowledge without supporting evidence; when the general diagnosis is grounded in provided sources and unknown specs are stated as unavailable, set unverified to false. Never fabricate numbers or product details.';

    const researchRes = await this.llm.chatComplete({
      model: this.env.researchModel,
      maxTokens: 1800,
      temperature: isDocOnly ? 0.15 : 0.3,
      reasoningEffort: 'none',
      jsonMode: true,
      messages: [
        { role: 'system', content: researchSystemPrompt },
        { role: 'user', content: researchPrompt },
      ],
    });

    const brief = this.llm.parseJson<ResearchBrief>(researchRes.content);

    const langInstruction =
      lang.code === 'en-IN'
        ? `Write EVERYTHING (title, subtitle, part labels, scripts, key-term meanings, quiz) in clear, simple English ONLY. Do NOT use Hindi, Tamil, or any other regional script.`
        : `Write ALL prose, titles, subtitles, part labels, scripts, key-term meanings, quiz questions, option labels, and explanations in the NATIVE SCRIPT of ${lang.label} (${lang.sublabel}, code ${lang.code}) ONLY — never English or Romanized text, except short technical terms (e.g., MCB, R22, AC, Compressor, Multimeter).`;

    // Stage 2: Content LLM (Sarvam 105B — regional-language voice-friendly lesson)
    const contentRes = await this.llm.chatComplete({
      model: this.env.contentModel,
      maxTokens: 2200,
      temperature: 0.4,
      reasoningEffort: 'none',
      jsonMode: true,
      messages: [
        {
          role: 'system',
          content: `You are the SkillVaani Content LLM. Convert the technical research into a simple, practical, voice-first vocational lesson in ${lang.label} (${lang.code}).
Rules:
1. ${langInstruction}
2. Keep each part's script under 750 characters so Sarvam Bulbul TTS sounds crisp and natural.
3. Return ONLY valid JSON with keys:
   - title (short, clear title in ${lang.label})
   - subtitle (short equipment + goal summary in ${lang.label})
   - durationLabel (e.g. "4 min")
   - parts: array of 3 objects { label, script }
   - keyTerms: array of 3 objects { term (English technical term), meaning (simple explanation in ${lang.label}) }
   - quiz: array of 2 objects { question, options: 3 objects { id ("a"|"b"|"c"), label, icon (Material Symbol name like "bolt", "warning", "build", "check_circle") }, correctOptionId, explanation }`,
        },
        {
          role: 'user',
          content: `Equipment Context:\n${researchPrompt}\n\nTechnical Research Brief:\n${JSON.stringify(brief)}`,
        },
      ],
    });

    const draft = this.llm.parseJson<ContentLessonDraft>(contentRes.content);
    const id = `gen-${randomUUID().slice(0, 8)}`;
    const icon = NICHE_ICONS[context.niche.toLowerCase()] ?? 'handyman';
    const langCode = lang.code;

    const fixScript = async (text: string): Promise<string> => {
      const clean = (text ?? '').trim();
      if (!clean) return clean;
      if (langCode === 'en-IN' && /[\u0900-\u0D7F]/.test(clean)) {
        return this.sarvam.translate(clean, 'en-IN', 'auto');
      }
      return clean;
    };

    const fixedParts = await Promise.all(
      (draft.parts ?? []).slice(0, 4).map(async (p, idx) => {
        const lbl = await fixScript(p.label || `Part ${idx + 1}`);
        const scr = await fixScript(p.script);
        return {
          label: { [langCode]: lbl },
          script: { [langCode]: scr },
        };
      }),
    );

    const fixedKeyTerms = await Promise.all(
      (draft.keyTerms ?? []).slice(0, 4).map(async (kt) => ({
        term: kt.term,
        meaning: { [langCode]: await fixScript(kt.meaning) },
      })),
    );

    const lesson: GeneratedLesson = {
      id,
      isGenerated: true,
      languageCode: langCode,
      number: this.lessons.length + 1,
      title: (await fixScript(draft.title)) || `${context.brand ?? context.niche} — ${context.equipmentType}`,
      subtitle: (await fixScript(draft.subtitle)) || context.problem.slice(0, 80),
      durationLabel: draft.durationLabel || '4 min',
      icon,
      parts: fixedParts,
      keyTerms: fixedKeyTerms,
      doubts: [],
      quiz: (draft.quiz ?? []).slice(0, 3).map((q, idx) => ({
        id: `${id}-q${idx + 1}`,
        question: { [langCode]: q.question },
        options: (q.options ?? []).slice(0, 3).map((o, oIdx) => ({
          id: o.id || ['a', 'b', 'c'][oIdx] || String(oIdx),
          label: o.label,
          icon: o.icon || 'build',
        })),
        correctOptionId: q.correctOptionId || 'a',
        explanation: { [langCode]: q.explanation },
      })),
      context,
      researchSummary: `${brief.unverified ? '[Unverified] ' : ''}${brief.technicalSummary || ''}`,
      communitySources: communityTips.map((t) => ({
        id: t.id,
        contributorName: t.contributorName,
        yearsExperience: t.yearsExperience,
      })),
      webSources: webResults
        .filter((r) => !brief.sources?.length || brief.sources.includes(r.url))
        .slice(0, 5)
        .map((r) => ({ title: r.title, url: r.url })),
      modelsUsed: {
        research: researchRes.model,
        content: contentRes.model,
      },
      createdAt: new Date().toISOString(),
    };

    this.lessons.unshift(lesson);
    this.save(lesson);
    return lesson;
  }
}
