import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { config as loadEnv } from 'dotenv';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { AppModule } from './app.module';
import { EnvService } from './config/env';

const parentEnv = join(process.cwd(), '..', '.env');
if (existsSync(parentEnv)) loadEnv({ path: parentEnv });
loadEnv();

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const env = app.get(EnvService);

  app.enableCors();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  await app.listen(env.port);
  console.log(`SkillVaani listening on http://localhost:${env.port}`);
  console.log(`Sarvam API key configured: ${env.sarvamConfigured}`);
}

void bootstrap();
