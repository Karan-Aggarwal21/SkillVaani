export interface KeyTerm {
  term: string;
  meaning: Record<string, string>;
}

export interface QuizOption {
  id: string;
  label: string;
  icon: string;
}

export interface QuizQuestion {
  id: string;
  question: Record<string, string>;
  options: QuizOption[];
  correctOptionId: string;
  explanation: Record<string, string>;
}

export interface LessonDoubt {
  keywords: string[];
  answer: Record<string, string>;
}

export interface Lesson {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  durationLabel: string;
  icon: string;
  parts: Array<{
    label: Record<string, string>;
    script: Record<string, string>;
  }>;
  keyTerms: KeyTerm[];
  doubts: LessonDoubt[];
  quiz: QuizQuestion[];
}

export interface Course {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  lessons: Lesson[];
}

export interface LanguageOption {
  code: string;
  label: string;
  sublabel: string;
  speaker: string;
}

export interface Catalog {
  languages: LanguageOption[];
  courses: Course[];
}
