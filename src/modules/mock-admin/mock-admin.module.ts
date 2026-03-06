import { Module } from '@nestjs/common';
import { MockAdminController } from './mock-admin.controller.js';
import { MockAdminService } from './mock-admin.service.js';
import { PbxModule } from '../pbx/pbx.module.js';

@Module({
  imports: [PbxModule],
  controllers: [MockAdminController],
  providers: [MockAdminService],
  exports: [MockAdminService],
})
export class MockAdminModule {}
