import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Type } from 'class-transformer';
import { IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { Response } from 'express';
import { existsSync } from 'node:fs';
import { CommunityService } from './community.service';
import { ContributionStatus } from './community.types';

class SubmitContributionDto {
  @IsString()
  @IsNotEmpty()
  contributorName: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  yearsExperience: number;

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

  @IsString()
  @IsNotEmpty()
  languageCode: string;

  @IsOptional()
  @IsString()
  transcript?: string;

  @IsOptional()
  @IsString()
  practicalObservations?: string;

  @IsOptional()
  @IsString()
  recommendations?: string;
}

class ReviewContributionDto {
  @IsIn(['approved', 'rejected'])
  status: 'approved' | 'rejected';

  @IsOptional()
  @IsString()
  reviewNote?: string;
}

@Controller('api/community')
export class CommunityController {
  constructor(private readonly community: CommunityService) {}

  @Get()
  list(
    @Query('status') status?: ContributionStatus,
    @Query('niche') niche?: string,
  ) {
    return this.community.list({ status, niche });
  }

  @Get('leaderboard')
  leaderboard() {
    return this.community.leaderboard();
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  submit(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: SubmitContributionDto,
  ) {
    return this.community.submit({ ...dto, file });
  }

  @Post(':id/review')
  @HttpCode(HttpStatus.OK)
  review(@Param('id') id: string, @Body() dto: ReviewContributionDto) {
    return this.community.review(id, dto.status, dto.reviewNote);
  }

  @Get('audio/:filename')
  streamAudio(@Param('filename') filename: string, @Res() res: Response): void {
    const filePath = this.community.getAudioPath(filename);
    if (!existsSync(filePath)) {
      throw new NotFoundException('Audio recording not found');
    }
    res.sendFile(filePath);
  }
}
