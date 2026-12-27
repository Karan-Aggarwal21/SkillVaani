import { IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class TtsDto {
  @IsString()
  @IsNotEmpty()
  text: string;

  @IsString()
  @IsNotEmpty()
  languageCode: string;

  @IsOptional()
  @IsString()
  speaker?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.5)
  @Max(2.0)
  pace?: number;

  @IsOptional()
  @IsIn(['mp3', 'wav', 'aac', 'opus'])
  codec?: 'mp3' | 'wav' | 'aac' | 'opus';
}

export class TtsStreamQueryDto {
  @IsString()
  @IsNotEmpty()
  text: string;

  @IsString()
  @IsNotEmpty()
  languageCode: string;

  @IsOptional()
  @IsString()
  speaker?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.5)
  @Max(2.0)
  pace?: number;

  @IsOptional()
  @IsIn(['mp3', 'wav', 'aac', 'opus'])
  codec?: 'mp3' | 'wav' | 'aac' | 'opus';
}
