import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { ConfigService } from '@nestjs/config';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  const configService = app.get(ConfigService);
  const port = configService.get<number>('port', 3001);
  const corsOrigin = configService.get<string>('cors.origin', '*');

  // 静态文件服务
  app.useStaticAssets(join(process.cwd(), 'public'));

  // CORS
  app.enableCors({
    origin: corsOrigin === '*' ? true : corsOrigin.split(','),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  });

  await app.listen(port);

  console.log(`\n🚀 CRM Traffic Mock 服务已启动`);
  console.log(`   管理页面:  http://localhost:${port}/`);
  console.log(`   PBX Mock:  http://localhost:${port}/modules/`);
  console.log(`   管理接口:  http://localhost:${port}/mock/`);
  console.log('');
}
void bootstrap();
