import { BadRequestException, Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { EnvService } from '../config/env';
import { CoursesService } from '../courses/courses.service';
import { SupabaseService } from '../database/supabase.service';
import { LessonGeneratorService } from '../learning/lesson-generator.service';

export interface QuizScore {
  correct: number;
  total: number;
}

export interface LearnerProgress {
  learnerId: string;
  languageCode: string;
  courseId: string;
  currentLessonId: string;
  completedLessonIds: string[];
  quizScores: Record<string, QuizScore>;
  updatedAt: string;
}

@Injectable()
export class ProgressService implements OnModuleInit {
  private readonly logger = new Logger(ProgressService.name);
  private readonly filePath: string;
  private state: LearnerProgress;

  constructor(
    private readonly env: EnvService,
    private readonly courses: CoursesService,
    private readonly generator: LessonGeneratorService,
    private readonly supabase: SupabaseService,
  ) {
    this.filePath = join(__dirname, '..', '..', 'data', 'progress.json');
    this.state = this.load();
  }

  async onModuleInit(): Promise<void> {
    const client = this.supabase.client;
    if (!client) return;

    const { data, error } = await client
      .from('learner_progress')
      .select('*')
      .eq('learner_id', this.env.learnerId)
      .maybeSingle();

    if (error) {
      this.logger.warn(`Supabase learner_progress load failed: ${error.message}`);
      return;
    }

    if (!data) {
      await this.syncToSupabase();
      return;
    }

    this.state = {
      learnerId: data.learner_id,
      languageCode: data.language_code,
      courseId: data.course_id,
      currentLessonId: data.current_lesson_id,
      completedLessonIds: Array.isArray(data.completed_lesson_ids) ? data.completed_lesson_ids : [],
      quizScores: (data.quiz_scores as Record<string, QuizScore>) ?? {},
      updatedAt: data.updated_at ?? new Date().toISOString(),
    };
  }

  private async syncToSupabase(): Promise<void> {
    const client = this.supabase.client;
    if (!client) return;
    const { error } = await client.from('learner_progress').upsert({
      learner_id: this.state.learnerId,
      language_code: this.state.languageCode,
      course_id: this.state.courseId,
      current_lesson_id: this.state.currentLessonId,
      completed_lesson_ids: this.state.completedLessonIds,
      quiz_scores: this.state.quizScores,
      updated_at: this.state.updatedAt,
    });
    if (error) this.logger.warn(`Supabase learner_progress upsert failed: ${error.message}`);
  }

  private defaults(): LearnerProgress {
    return {
      learnerId: this.env.learnerId,
      languageCode: 'en-IN',
      courseId: 'electrician-basics',
      currentLessonId: 'lesson-4',
      completedLessonIds: ['lesson-1', 'lesson-2', 'lesson-3'],
      quizScores: {},
      updatedAt: new Date().toISOString(),
    };
  }

  private load(): LearnerProgress {
    if (!existsSync(this.filePath)) return this.defaults();
    try {
      const saved = JSON.parse(readFileSync(this.filePath, 'utf8')) as Partial<LearnerProgress>;
      return { ...this.defaults(), ...saved, learnerId: this.env.learnerId };
    } catch {
      return this.defaults();
    }
  }

  private save(): void {
    this.state.updatedAt = new Date().toISOString();
    if (this.supabase.isEnabled) {
      void this.syncToSupabase();
      return;
    }
    writeFileSync(this.filePath, JSON.stringify(this.state, null, 2), 'utf8');
  }

  get(): LearnerProgress {
    return this.state;
  }

  updatePreferences(input: {
    languageCode?: string;
    courseId?: string;
    currentLessonId?: string;
  }): LearnerProgress {
    if (input.languageCode && !this.courses.getLanguage(input.languageCode)) {
      throw new BadRequestException(`Unsupported language_code: ${input.languageCode}`);
    }
    if (input.courseId) {
      const course = this.courses.getCourse(input.courseId);
      this.state.courseId = course.id;
      if (!input.currentLessonId) {
        this.state.currentLessonId = course.lessons[0].id;
      }
    }
    if (input.currentLessonId) {
      const gen = this.generator.findById(input.currentLessonId);
      if (gen) {
        this.state.currentLessonId = gen.id;
      } else {
        const found = this.courses.findLessonById(input.currentLessonId);
        if (!found) throw new NotFoundException(`Lesson not found: ${input.currentLessonId}`);
        this.state.currentLessonId = input.currentLessonId;
        this.state.courseId = found.course.id;
      }
    }
    if (input.languageCode) this.state.languageCode = input.languageCode;
    this.save();
    return this.state;
  }

  completeLesson(lessonId: string): LearnerProgress {
    const gen = this.generator.findById(lessonId);
    if (gen) {
      if (!this.state.completedLessonIds.includes(lessonId)) {
        this.state.completedLessonIds.push(lessonId);
      }
      this.state.currentLessonId = gen.id;
      this.save();
      return this.state;
    }
    const found = this.courses.findLessonById(lessonId);
    if (!found) throw new NotFoundException(`Lesson not found: ${lessonId}`);
    if (!this.state.completedLessonIds.includes(lessonId)) {
      this.state.completedLessonIds.push(lessonId);
    }
    const { course, lesson } = found;
    const next = course.lessons.find((l) => l.number === lesson.number + 1);
    this.state.currentLessonId = next?.id ?? lesson.id;
    this.save();
    return this.state;
  }

  recordQuiz(lessonId: string, score: QuizScore): LearnerProgress {
    const gen = this.generator.findById(lessonId);
    if (!gen && !this.courses.findLessonById(lessonId)) {
      throw new NotFoundException(`Lesson not found: ${lessonId}`);
    }
    this.state.quizScores[lessonId] = score;
    this.save();
    return this.state;
  }
}
