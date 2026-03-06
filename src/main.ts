import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  const configService = app.get(ConfigService);
  const port = configService.get<number>('port', 3001);
  const corsOrigin = configService.get<string>('cors.origin', '*');

  // CORS
  app.enableCors({
    origin: corsOrigin === '*' ? true : corsOrigin.split(','),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  });

  await app.listen(port);

  console.log(`\n🚀 CRM Traffic Mock 服务已启动`);
  console.log(`   PBX Mock:  http://localhost:${port}/modules/`);
  console.log(`   管理接口:  http://localhost:${port}/mock/`);
  console.log('');
}
void bootstrap();
