import { Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { ApiExceptionFilter, ApiResponseInterceptor } from './common/api-response';
import { AppController } from './app.controller';
import { CommunityController } from './community/community.controller';
import { CommunityService } from './community/community.service';
import { EnvService } from './config/env';
import { CoursesController } from './courses/courses.controller';
import { CoursesService } from './courses/courses.service';
import { SupabaseService } from './database/supabase.service';
import { LearningController } from './learning/learning.controller';
import { LearningService } from './learning/learning.service';
import { LessonGeneratorService } from './learning/lesson-generator.service';
import { WebSearchService } from './learning/web-search.service';
import { ProgressController } from './progress/progress.controller';
import { ProgressService } from './progress/progress.service';
import { SarvamController } from './sarvam/sarvam.controller';
import { SarvamDocAiService } from './sarvam/sarvam-doc-ai.service';
import { SarvamLlmService } from './sarvam/sarvam-llm.service';
import { SarvamService } from './sarvam/sarvam.service';

@Module({
  controllers: [
    AppController,
    CoursesController,
    LearningController,
    ProgressController,
    SarvamController,
    CommunityController,
  ],
  providers: [
    EnvService,
    SupabaseService,
    CoursesService,
    SarvamService,
    SarvamLlmService,
    SarvamDocAiService,
    CommunityService,
    WebSearchService,
    LessonGeneratorService,
    LearningService,
    ProgressService,
    { provide: APP_INTERCEPTOR, useClass: ApiResponseInterceptor },
    { provide: APP_FILTER, useClass: ApiExceptionFilter },
  ],
})
export class AppModule {}
