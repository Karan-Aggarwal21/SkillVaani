import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { IsInt, Max, Min } from 'class-validator';
import { ProgressService } from './progress.service';
import { UpdatePreferencesDto } from './progress.dto';

class QuizScoreDto {
  @IsInt()
  @Min(0)
  correct: number;

  @IsInt()
  @Min(1)
  @Max(50)
  total: number;
}

@Controller('api/progress')
export class ProgressController {
  constructor(private readonly progress: ProgressService) {}

  @Get()
  get() {
    return this.progress.get();
  }

  @Post('preferences')
  @HttpCode(HttpStatus.OK)
  updatePreferences(@Body() dto: UpdatePreferencesDto) {
    return this.progress.updatePreferences(dto);
  }

  @Post('lessons/:lessonId/complete')
  @HttpCode(HttpStatus.OK)
  completeLesson(@Param('lessonId') lessonId: string) {
    return this.progress.completeLesson(lessonId);
  }

  @Post('lessons/:lessonId/quiz-score')
  @HttpCode(HttpStatus.OK)
  recordQuiz(
    @Param('lessonId') lessonId: string,
    @Body() dto: QuizScoreDto,
  ) {
    return this.progress.recordQuiz(lessonId, {
      correct: dto.correct,
      total: dto.total,
    });
  }
}
