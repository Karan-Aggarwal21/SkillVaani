import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { AskHistoryTurn, LearningService } from './learning.service';
import { LessonGeneratorService } from './lesson-generator.service';

class AskDto {
  @IsString()
  @IsNotEmpty()
  lessonId: string;

  @IsString()
  @IsNotEmpty()
  languageCode: string;

  @IsOptional()
  @IsString()
  question?: string;

  @IsOptional()
  history?: AskHistoryTurn[] | string;
}

class GradeDto {
  @IsString()
  @IsNotEmpty()
  lessonId: string;

  @IsString()
  @IsNotEmpty()
  questionId: string;

  @IsString()
  @IsNotEmpty()
  optionId: string;

  @IsString()
  @IsNotEmpty()
  languageCode: string;
}

class GenerateLessonDto {
  @IsString()
  @IsNotEmpty()
  niche: string;

  @IsString()
  @IsNotEmpty()
  equipmentType: string;

  @IsOptional()
  @IsString()
  brand?: string;

  @IsOptional()
  @IsString()
  model?: string;

  @IsOptional()
  @IsString()
  manufacturingYear?: string;

  @IsOptional()
  @IsString()
  problem?: string;

  @IsString()
  @IsNotEmpty()
  languageCode: string;
}

class GenerateFromDocumentDto {
  @IsString()
  @IsNotEmpty()
  languageCode: string;

  @IsOptional()
  @IsString()
  niche?: string;

  @IsOptional()
  @IsString()
  equipmentType?: string;

  @IsOptional()
  @IsString()
  brand?: string;

  @IsOptional()
  @IsString()
  problem?: string;

  @IsOptional()
  @IsString()
  contentType?: 'printed' | 'handwritten' | 'mixed';
}

@Controller('api')
export class LearningController {
  constructor(
    private readonly learning: LearningService,
    private readonly generator: LessonGeneratorService,
  ) {}

  @Get('lessons/generated')
  listGenerated() {
    return this.generator.list();
  }

  @Post('lessons/generate')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  generateLesson(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: GenerateLessonDto,
  ) {
    return this.generator.generate({ ...dto, file });
  }

  @Post('lessons/from-document')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  generateFromDocument(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: GenerateFromDocumentDto,
  ) {
    return this.generator.generateFromDocument({ ...dto, file });
  }

  @Post('ask')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('file'))
  ask(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: AskDto,
  ) {
    let history: AskHistoryTurn[] | undefined;
    if (Array.isArray(dto.history)) {
      history = dto.history;
    } else if (typeof dto.history === 'string' && dto.history.trim()) {
      try {
        history = JSON.parse(dto.history) as AskHistoryTurn[];
      } catch {
        history = undefined;
      }
    }

    return this.learning.ask({
      lessonId: dto.lessonId,
      languageCode: dto.languageCode,
      question: dto.question,
      history,
      file,
    });
  }

  @Post('quiz/grade')
  @HttpCode(HttpStatus.OK)
  grade(@Body() dto: GradeDto) {
    return this.learning.grade(dto);
  }
}
