import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { SarvamService } from './sarvam.service';
import { TtsDto, TtsStreamQueryDto } from './sarvam.dto';

@Controller('api')
export class SarvamController {
  constructor(private readonly sarvam: SarvamService) {}

  @Post('tts')
  @HttpCode(HttpStatus.OK)
  synthesize(@Body() dto: TtsDto) {
    return this.sarvam.synthesize({
      text: dto.text,
      languageCode: dto.languageCode,
      speaker: dto.speaker,
      pace: dto.pace ?? 1,
      codec: dto.codec ?? 'mp3',
    });
  }

  @Get('tts/stream')
  async stream(
    @Query() query: TtsStreamQueryDto,
    @Res() res: Response,
  ): Promise<void> {
    const result = await this.sarvam.stream({
      text: query.text,
      languageCode: query.languageCode,
      speaker: query.speaker,
      pace: query.pace ?? 1,
      codec: query.codec ?? 'mp3',
    });
    res.setHeader('Content-Type', result.mimeType);
    res.setHeader('Cache-Control', 'no-store');
    result.stream.on('error', () => {
      if (!res.headersSent) res.status(502).end();
      else res.destroy();
    });
    result.stream.pipe(res);
  }

  @Post('stt')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('file'))
  transcribe(
    @UploadedFile() file: Express.Multer.File,
    @Body('languageCode') languageCode?: string,
  ) {
    return this.sarvam.transcribe(file, languageCode);
  }

  @Post('sts')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('file'))
  speechToSpeech(
    @UploadedFile() file: Express.Multer.File,
    @Body('targetLanguageCode') targetLanguageCode = 'en-IN',
    @Body('sourceLanguageCode') sourceLanguageCode?: string,
  ) {
    return this.sarvam.speechToSpeech({
      file,
      sourceLanguageCode,
      targetLanguageCode,
    });
  }

  @Post('translate')
  @HttpCode(HttpStatus.OK)
  async translate(
    @Body('text') text: string,
    @Body('targetLanguageCode') targetLanguageCode: string,
    @Body('sourceLanguageCode') sourceLanguageCode = 'auto',
  ) {
    const translatedText = await this.sarvam.translate(
      text,
      targetLanguageCode,
      sourceLanguageCode,
    );
    return { translatedText, targetLanguageCode };
  }
}
