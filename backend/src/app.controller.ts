import { Controller, Get } from '@nestjs/common';
import { EnvService } from './config/env';

@Controller('api/health')
export class AppController {
  constructor(private readonly env: EnvService) {}

  @Get()
  health() {
    return {
      ok: true,
      service: 'SkillVaani',
      ttsModel: this.env.ttsModel,
      sttModel: this.env.sttModel,
      sarvamConfigured: this.env.sarvamConfigured,
    };
  }
}
