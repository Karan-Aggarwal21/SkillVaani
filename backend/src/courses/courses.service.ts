import { Injectable, NotFoundException } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Catalog, Course, LanguageOption, Lesson } from './course.types';

@Injectable()
export class CoursesService {
  private readonly catalog: Catalog;

  constructor() {
    const path = join(__dirname, '..', '..', 'data', 'catalog.json');
    this.catalog = JSON.parse(readFileSync(path, 'utf8')) as Catalog;
  }

  getLanguages(): LanguageOption[] {
    return this.catalog.languages;
  }

  getLanguage(code: string): LanguageOption | undefined {
    return this.catalog.languages.find((l) => l.code === code);
  }

  getCourses(): Array<Omit<Course, 'lessons'> & { lessonCount: number }> {
    return this.catalog.courses.map(({ lessons, ...course }) => ({
      ...course,
      lessonCount: lessons.length,
    }));
  }

  getCourse(courseId: string): Course {
    const course = this.catalog.courses.find((c) => c.id === courseId);
    if (!course) throw new NotFoundException(`Course not found: ${courseId}`);
    return course;
  }

  getLesson(courseId: string, lessonId: string): Lesson {
    const lesson = this.getCourse(courseId).lessons.find((l) => l.id === lessonId);
    if (!lesson) throw new NotFoundException(`Lesson not found: ${lessonId}`);
    return lesson;
  }

  findLessonById(lessonId: string): { course: Course; lesson: Lesson } | undefined {
    for (const course of this.catalog.courses) {
      const lesson = course.lessons.find((l) => l.id === lessonId);
      if (lesson) return { course, lesson };
    }
    return undefined;
  }
}
