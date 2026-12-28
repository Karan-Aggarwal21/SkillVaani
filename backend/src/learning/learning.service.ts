import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EnvService } from '../config/env';
import { CoursesService } from '../courses/courses.service';
import { Lesson } from '../courses/course.types';
import { CommunityService } from '../community/community.service';
import { SarvamLlmService } from '../sarvam/sarvam-llm.service';
import { SarvamService } from '../sarvam/sarvam.service';
import { GeneratedLesson, LessonGeneratorService } from './lesson-generator.service';

export interface AskHistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface AskResult {
  lessonId: string;
  languageCode: string;
  question: string;
  answer: string;
  matched: boolean;
  fromAudio: boolean;
  aiGenerated: boolean;
  communitySources: Array<{ id: string; contributorName: string; yearsExperience: number }>;
  suggestions: string[];
}

export interface GradeResult {
  lessonId: string;
  questionId: string;
  selectedOptionId: string;
  correct: boolean;
  correctOptionId: string;
  explanation: string;
}

@Injectable()
export class LearningService {
  constructor(
    private readonly env: EnvService,
    private readonly courses: CoursesService,
    private readonly generator: LessonGeneratorService,
    private readonly community: CommunityService,
    private readonly sarvam: SarvamService,
    private readonly llm: SarvamLlmService,
  ) {}

  private findLesson(lessonId: string): { lesson: Lesson; generated?: GeneratedLesson } {
    const generated = this.generator.findById(lessonId);
    if (generated) return { lesson: generated, generated };
    const curated = this.courses.findLessonById(lessonId);
    if (curated) return { lesson: curated.lesson };
    throw new NotFoundException(`Lesson not found: ${lessonId}`);
  }

  private localized(value: Record<string, string>, languageCode: string): string {
    return value[languageCode] ?? value['en-IN'] ?? Object.values(value)[0] ?? '';
  }

  suggestions(lesson: Lesson, languageCode: string): string[] {
    const out = lesson.quiz
      .slice(0, 2)
      .map((q) => this.localized(q.question, languageCode));
    for (const keyTerm of lesson.keyTerms.slice(0, 2)) {
      const prompt = `What is ${keyTerm.term}?`;
      if (!out.includes(prompt)) out.push(prompt);
    }
    return out.slice(0, 4);
  }

  private resolveCuratedAnswer(
    lesson: Lesson,
    question: string,
    languageCode: string,
  ): { answer: string; matched: boolean } {
    const normalized = question.toLowerCase().trim();
    let bestScore = 0;
    let bestAnswer = '';

    for (const doubt of lesson.doubts) {
      const score = doubt.keywords.reduce(
        (sum, keyword) => sum + (normalized.includes(keyword.toLowerCase()) ? 1 : 0),
        0,
      );
      if (score > bestScore) {
        bestScore = score;
        bestAnswer = this.localized(doubt.answer, languageCode);
      }
    }
    if (bestScore > 0) return { answer: bestAnswer, matched: true };

    for (const keyTerm of lesson.keyTerms) {
      if (normalized.includes(keyTerm.term.toLowerCase())) {
        return {
          answer: `${keyTerm.term}: ${this.localized(keyTerm.meaning, languageCode)}`,
          matched: true,
        };
      }
    }

    const core = lesson.parts[0]
      ? this.localized(lesson.parts[0].script, languageCode)
      : '';
    return {
      answer: core || `Listen to Lesson ${lesson.number}: ${lesson.title}.`,
      matched: false,
    };
  }

  async ask(input: {
    lessonId: string;
    languageCode: string;
    question?: string;
    history?: AskHistoryTurn[];
    file?: Express.Multer.File;
  }): Promise<AskResult> {
    const { lesson, generated } = this.findLesson(input.lessonId);
    const lang = this.courses.getLanguage(input.languageCode);
    if (!lang) {
      throw new BadRequestException(`Unsupported language_code: ${input.languageCode}`);
    }

    let question = (input.question ?? '').trim();
    let fromAudio = false;

    if (input.file?.buffer?.length) {
      const keyterms = lesson.keyTerms.map((k) => k.term);
      const stt = await this.sarvam.transcribe(input.file, input.languageCode, keyterms);
      question = stt.transcript;
      fromAudio = true;
    }
    if (!question) {
      throw new BadRequestException('Provide a question or an audio recording');
    }

    // 1. Try curated doubt / key-term match first for instant deterministic answers
    const curated = this.resolveCuratedAnswer(lesson, question, input.languageCode);
    if (curated.matched && !input.history?.length && !generated) {
      return {
        lessonId: input.lessonId,
        languageCode: input.languageCode,
        question,
        answer: curated.answer,
        matched: true,
        fromAudio,
        aiGenerated: false,
        communitySources: [],
        suggestions: this.suggestions(lesson, input.languageCode),
      };
    }

    // 2. Context-aware AI Doubt Resolution (Sarvam 105B Conversations + Community Knowledge)
    if (this.env.sarvamConfigured) {
      const communityTips = await this.community.searchRelevant(
        question,
        generated?.context.niche,
        generated?.context.brand,
        2,
      );

      const lessonScriptSummary = lesson.parts
        .map((p) => `${this.localized(p.label, input.languageCode)}: ${this.localized(p.script, input.languageCode)}`)
        .join('\n');

      const equipmentInfo = generated
        ? `Niche: ${generated.context.niche}, Equipment: ${generated.context.brand ?? ''} ${generated.context.model ?? ''} ${generated.context.equipmentType} (${generated.context.manufacturingYear ?? 'unspecified year'}), Original Goal: ${generated.context.problem}`
        : `Lesson: ${lesson.title} — ${lesson.subtitle}`;

      const tipsText = communityTips.length
        ? `\nCommunity Expert Tips:\n${communityTips.map((t) => `- ${t.contributorName} (${t.yearsExperience} yrs): ${t.recommendations}`).join('\n')}`
        : '';

      const historyMessages = (input.history ?? []).slice(-6).map((h) => ({
        role: h.role,
        content: h.content,
      }));

      try {
        const langRule =
          lang.code === 'en-IN'
            ? '- Answer ONLY in clear, simple English. Do NOT use Hindi, Tamil, or any other regional script.'
            : `- Answer directly, practically, and safely in ${lang.label} using its NATIVE SCRIPT (never Romanized text) in 3-5 short sentences (under 500 characters) so it sounds natural when spoken aloud by Sarvam TTS.\n- Keep only short English technical terms intact (e.g. MCB, R22, compressor, capacitor, multimeter).`;

        const completion = await this.llm.chatComplete({
          model: this.env.conversationModel,
          maxTokens: 600,
          temperature: 0.4,
          messages: [
            {
              role: 'system',
              content: `You are SkillVaani's voice-first vocational mentor answering a technician's follow-up doubt in ${lang.label} (${lang.code}).
Context: ${equipmentInfo}
Lesson Summary:
${lessonScriptSummary}${tipsText}

Rules:
${langRule}
- If the learner's situation differs from the lesson, adapt your diagnostic advice to their specific question.
- Base model-specific numbers and specifications only on the provided lesson, summary, and community tips. If that evidence is absent, say you do not have verified information and never invent values.`,
            },
            ...historyMessages,
            { role: 'user', content: question },
          ],
        });

        let finalAnswer = completion.content;
        if (lang.code === 'en-IN' && /[\u0900-\u0D7F]/.test(finalAnswer)) {
          finalAnswer = await this.sarvam.translate(finalAnswer, 'en-IN', 'auto');
        }

        return {
          lessonId: input.lessonId,
          languageCode: input.languageCode,
          question,
          answer: finalAnswer,
          matched: true,
          fromAudio,
          aiGenerated: true,
          communitySources: communityTips.map((t) => ({
            id: t.id,
            contributorName: t.contributorName,
            yearsExperience: t.yearsExperience,
          })),
          suggestions: this.suggestions(lesson, input.languageCode),
        };
      } catch {
        // Fall through to curated fallback if upstream chat call fails
      }
    }

    return {
      lessonId: input.lessonId,
      languageCode: input.languageCode,
      question,
      answer: curated.answer,
      matched: curated.matched,
      fromAudio,
      aiGenerated: false,
      communitySources: [],
      suggestions: this.suggestions(lesson, input.languageCode),
    };
  }

  grade(input: {
    lessonId: string;
    questionId: string;
    optionId: string;
    languageCode: string;
  }): GradeResult {
    const { lesson } = this.findLesson(input.lessonId);
    const question = lesson.quiz.find((q) => q.id === input.questionId);
    if (!question) throw new NotFoundException(`Question not found: ${input.questionId}`);

    return {
      lessonId: input.lessonId,
      questionId: question.id,
      selectedOptionId: input.optionId,
      correct: question.correctOptionId === input.optionId,
      correctOptionId: question.correctOptionId,
      explanation: this.localized(question.explanation, input.languageCode),
    };
  }
}
